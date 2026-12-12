import { isValidMidi, MIDI_MAX, MIDI_MIN } from '../music/midi'
import type { PlaybackClock, PlaybackOutputPort } from '../playback/PlaybackEngine'
import type {
  PianoNoteEvent,
  PianoRecording,
  RecordingPlaybackSnapshot,
  RecordingPlaybackStatus,
  TargetSequenceMode,
} from '../../types/recording'

export const MIN_RECORDING_SPEED = 0.5
export const MAX_RECORDING_SPEED = 1.5
export const MIN_TRANSPOSE_SEMITONES = -12
export const MAX_TRANSPOSE_SEMITONES = 12

export type RecordingPlaybackListener = (snapshot: RecordingPlaybackSnapshot) => void

const TICK_MS = 20
const CLUSTER_WINDOW_MS = 40

function recordingSourceId(eventId: string): string {
  return `recording:${eventId}`
}

function clampSpeed(speed: number): number {
  if (typeof speed !== 'number' || Number.isNaN(speed)) return 1
  return Math.min(Math.max(speed, MIN_RECORDING_SPEED), MAX_RECORDING_SPEED)
}

function clampVolume(volume: number): number {
  if (typeof volume !== 'number' || Number.isNaN(volume)) return 0.85
  return Math.min(Math.max(volume, 0), 1)
}

function clampTranspose(semitones: number): number {
  if (typeof semitones !== 'number' || Number.isNaN(semitones)) return 0
  return Math.min(Math.max(Math.round(semitones), MIN_TRANSPOSE_SEMITONES), MAX_TRANSPOSE_SEMITONES)
}

export function transposeMidiSafe(midi: number, semitones: number): number | null {
  const shifted = midi + semitones
  return shifted >= MIDI_MIN && shifted <= MIDI_MAX && isValidMidi(shifted) ? shifted : null
}

/** True when any two events in the recording overlap in time. */
export function isPolyphonicRecording(events: readonly PianoNoteEvent[]): boolean {
  const sorted = [...events].sort((a, b) => a.startTimeMs - b.startTimeMs)
  let maxEnd = -1
  for (const event of sorted) {
    if (event.startTimeMs < maxEnd - 5) return true
    maxEnd = Math.max(maxEnd, event.startTimeMs + event.durationMs)
  }
  return false
}

/**
 * Selects a deterministic monophonic target note sequence from a recording
 * according to the user's chosen strategy (`highest`, `lowest`, or `custom`).
 */
export function selectTargetEventIds(
  events: readonly PianoNoteEvent[],
  mode: TargetSequenceMode,
  customIds: ReadonlySet<string> = new Set(),
): Set<string> {
  if (mode === 'custom') {
    const validIds = new Set(events.map((e) => e.id))
    const selected = new Set<string>()
    for (const id of customIds) {
      if (validIds.has(id)) selected.add(id)
    }
    return selected
  }

  const sorted = [...events].sort((a, b) => a.startTimeMs - b.startTimeMs || a.midi - b.midi)
  const selected = new Set<string>()
  let i = 0
  while (i < sorted.length) {
    const clusterStart = sorted[i].startTimeMs
    let best = sorted[i]
    let j = i + 1
    while (j < sorted.length && sorted[j].startTimeMs - clusterStart <= CLUSTER_WINDOW_MS) {
      const candidate = sorted[j]
      if (mode === 'highest' ? candidate.midi > best.midi : candidate.midi < best.midi) {
        best = candidate
      }
      j += 1
    }
    selected.add(best.id)
    i = j
  }
  return selected
}

const DEFAULT_CLOCK: PlaybackClock = {
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
  clearInterval: (id) => globalThis.clearInterval(id),
}

interface SoundingEntry {
  event: PianoNoteEvent
  playedMidi: number
}

/**
 * Framework-independent MIDI recording playback engine (Phase 4.10).
 * Supports Play, Pause, Resume, Stop, Seek, Loop, Speed (pitch-preserving),
 * Volume, and non-destructive Transpose without mutating original recording data.
 */
export class RecordingPlaybackEngine {
  private readonly output: PlaybackOutputPort
  private readonly clock: PlaybackClock
  private readonly listeners = new Set<RecordingPlaybackListener>()

  private status: RecordingPlaybackStatus = 'stopped'
  private recordingId: string | null = null
  private events: readonly PianoNoteEvent[] = []
  private durationMs = 0
  private currentTimeMs = 0
  private speedMultiplier = 1.0
  private volume = 0.85
  private transposeSemitones = 0
  private loop = false

  private targetEventIds = new Set<string>()

  private timerId: ReturnType<typeof setInterval> | null = null
  private lastTickMs = 0
  private playGeneration = 0

  private readonly sounding = new Map<string, SoundingEntry>()
  private readonly triggeredIds = new Set<string>()
  private snapshot: RecordingPlaybackSnapshot

  constructor(output: PlaybackOutputPort, clock: PlaybackClock = DEFAULT_CLOCK) {
    this.output = output
    this.clock = clock
    this.snapshot = this.buildSnapshot()
  }

  subscribe(listener: RecordingPlaybackListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): RecordingPlaybackSnapshot {
    return this.snapshot
  }

  load(
    recording: PianoRecording | null,
    targetMode: TargetSequenceMode = 'highest',
    customTargetIds?: ReadonlySet<string>,
  ): void {
    this.stopInternal(false)
    if (!recording) {
      this.recordingId = null
      this.events = []
      this.durationMs = 0
      this.targetEventIds = new Set()
      this.emit()
      return
    }
    this.recordingId = recording.id
    // Store sorted shallow copy; never mutate caller's recording object.
    this.events = [...recording.events].sort(
      (a, b) => a.startTimeMs - b.startTimeMs || a.midi - b.midi,
    )
    this.durationMs = recording.durationMs
    this.targetEventIds = selectTargetEventIds(this.events, targetMode, customTargetIds)
    this.emit()
  }

  setTargetSelection(mode: TargetSequenceMode, customTargetIds?: ReadonlySet<string>): void {
    this.targetEventIds = selectTargetEventIds(this.events, mode, customTargetIds)
    this.emit()
  }

  async play(): Promise<void> {
    if (this.status === 'playing') return
    if (this.events.length === 0 || this.durationMs <= 0) return

    const gen = ++this.playGeneration
    const ready = await this.output.ensureAudioReady()
    if (!ready || gen !== this.playGeneration) return

    if (this.currentTimeMs >= this.durationMs) {
      this.currentTimeMs = 0
      this.triggeredIds.clear()
    }

    this.status = 'playing'
    this.lastTickMs = this.clock.now()
    this.processTime(this.currentTimeMs)
    this.startTimer()
    this.emit()
  }

  pause(): void {
    if (this.status !== 'playing') return
    this.playGeneration += 1
    this.stopTimer()
    this.releaseSoundingNotes()
    this.status = 'paused'
    this.emit()
  }

  resume(): Promise<void> {
    if (this.status !== 'paused') return Promise.resolve()
    return this.play()
  }

  stop(): void {
    this.stopInternal(true)
  }

  seek(timeMs: number): void {
    const clamped = Math.min(Math.max(timeMs, 0), this.durationMs)
    this.releaseSoundingNotes()
    this.currentTimeMs = clamped
    this.triggeredIds.clear()
    for (const event of this.events) {
      if (event.startTimeMs + event.durationMs <= clamped) {
        this.triggeredIds.add(event.id)
      }
    }
    if (this.status === 'playing') {
      this.lastTickMs = this.clock.now()
      this.processTime(this.currentTimeMs)
    }
    this.emit()
  }

  setSpeed(multiplier: number): void {
    const next = clampSpeed(multiplier)
    if (next === this.speedMultiplier) return
    this.speedMultiplier = next
    if (this.status === 'playing') {
      this.lastTickMs = this.clock.now()
    }
    this.emit()
  }

  setVolume(volume: number): void {
    const next = clampVolume(volume)
    if (next === this.volume) return
    this.volume = next
    this.emit()
  }

  setTranspose(semitones: number): void {
    const next = clampTranspose(semitones)
    if (next === this.transposeSemitones) return
    this.releaseSoundingNotes()
    this.transposeSemitones = next
    this.emit()
  }

  setLoop(loop: boolean): void {
    if (this.loop === loop) return
    this.loop = loop
    this.emit()
  }

  dispose(): void {
    this.stopInternal(true)
    this.listeners.clear()
  }

  private startTimer(): void {
    if (this.timerId !== null) return
    this.timerId = this.clock.setInterval(this.onTick, TICK_MS)
  }

  private stopTimer(): void {
    if (this.timerId === null) return
    this.clock.clearInterval(this.timerId)
    this.timerId = null
  }

  private readonly onTick = (): void => {
    if (this.status !== 'playing') return
    const now = this.clock.now()
    const elapsedMs = Math.max(0, now - this.lastTickMs) * this.speedMultiplier
    this.lastTickMs = now

    this.currentTimeMs = Math.min(this.currentTimeMs + elapsedMs, this.durationMs)
    this.processTime(this.currentTimeMs)

    if (this.currentTimeMs >= this.durationMs && this.sounding.size === 0) {
      if (this.loop) {
        this.currentTimeMs = 0
        this.triggeredIds.clear()
        this.processTime(0)
        this.emit()
      } else {
        this.stopInternal(true)
      }
      return
    }
    this.emit()
  }

  private processTime(timeMs: number): void {
    // 1. Release finished notes first.
    for (const [id, entry] of [...this.sounding]) {
      if (entry.event.startTimeMs + entry.event.durationMs <= timeMs) {
        this.sounding.delete(id)
        this.output.noteOff(entry.playedMidi, recordingSourceId(id))
      }
    }

    // 2. Trigger newly reached notes (non-destructive transpose & volume scaling).
    for (const event of this.events) {
      if (this.triggeredIds.has(event.id)) continue
      if (event.startTimeMs > timeMs) break
      this.triggeredIds.add(event.id)
      if (event.startTimeMs + event.durationMs > timeMs) {
        const playedMidi = transposeMidiSafe(event.midi, this.transposeSemitones)
        if (playedMidi === null) continue
        this.sounding.set(event.id, { event, playedMidi })
        const velocity = Math.min(Math.max(event.velocity * this.volume, 0), 1)
        this.output.noteOn(playedMidi, recordingSourceId(event.id), velocity)
      }
    }
  }

  private releaseSoundingNotes(): void {
    for (const [id, entry] of [...this.sounding]) {
      this.output.noteOff(entry.playedMidi, recordingSourceId(id))
    }
    this.sounding.clear()
  }

  private stopInternal(notify: boolean): void {
    this.playGeneration += 1
    this.stopTimer()
    this.releaseSoundingNotes()
    this.triggeredIds.clear()
    this.currentTimeMs = 0
    this.status = 'stopped'
    if (notify) this.emit()
  }

  private computeActiveTargetMidi(): number | null {
    // Prefer a currently sounding event belonging to the chosen target sequence.
    let candidate: SoundingEntry | null = null
    for (const entry of this.sounding.values()) {
      if (this.targetEventIds.has(entry.event.id)) {
        if (!candidate || entry.event.startTimeMs >= candidate.event.startTimeMs) {
          candidate = entry
        }
      }
    }
    if (candidate) return candidate.playedMidi

    // When paused/stopped/between notes, show the upcoming target note at or after currentTimeMs.
    for (const event of this.events) {
      if (!this.targetEventIds.has(event.id)) continue
      if (event.startTimeMs + event.durationMs > this.currentTimeMs) {
        return transposeMidiSafe(event.midi, this.transposeSemitones)
      }
    }
    return null
  }

  private buildSnapshot(): RecordingPlaybackSnapshot {
    return {
      status: this.status,
      recordingId: this.recordingId,
      currentTimeMs: this.currentTimeMs,
      durationMs: this.durationMs,
      speedMultiplier: this.speedMultiplier,
      volume: this.volume,
      transposeSemitones: this.transposeSemitones,
      loop: this.loop,
      activeEvents: [...this.sounding.values()].map((e) => e.event),
      activeTargetMidi: this.computeActiveTargetMidi(),
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }
}
