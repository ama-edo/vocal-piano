import { isValidMidi } from '../music/midi'
import { isUserPianoInputSource, type PianoNoteStreamEvent } from '../piano/PianoController'
import type {
  PianoNoteEvent,
  RecordingSnapshot,
  RecordingStatus,
} from '../../types/recording'

export interface RecordingClock {
  now(): number
  setInterval(callback: () => void, ms: number): ReturnType<typeof setInterval>
  clearInterval(id: ReturnType<typeof setInterval>): void
}

export type RecordingListener = (snapshot: RecordingSnapshot) => void

export interface CompletedRecordingData {
  durationMs: number
  events: PianoNoteEvent[]
}

interface OpenNote {
  id: string
  midi: number
  startTimeMs: number
  velocity: number
}

const MIN_NOTE_DURATION_MS = 10
const UI_TICK_MS = 100

const DEFAULT_CLOCK: RecordingClock = {
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
  clearInterval: (id) => globalThis.clearInterval(id),
}

function clampVelocity(velocity: number): number {
  if (typeof velocity !== 'number' || Number.isNaN(velocity)) return 0.8
  return Math.min(Math.max(velocity, 0), 1)
}

/**
 * Framework-independent MIDI note-event recorder (Phase 4.10).
 * Captures live user piano input (mouse, touch/pointer, computer keyboard)
 * via PianoController's unified note stream while ignoring playback/exercise
 * sources. Tracks active notes by (source, midi) for accurate polyphony.
 */
export class PianoRecordingEngine {
  private readonly clock: RecordingClock
  private readonly listeners = new Set<RecordingListener>()

  private status: RecordingStatus = 'idle'
  private accumulatedMs = 0
  private segmentStartMs = 0
  private eventCounter = 0

  private readonly openNotes = new Map<string, OpenNote>()
  private recordedEvents: PianoNoteEvent[] = []
  private timerId: ReturnType<typeof setInterval> | null = null
  private snapshot: RecordingSnapshot

  constructor(clock: RecordingClock = DEFAULT_CLOCK) {
    this.clock = clock
    this.snapshot = this.buildSnapshot()
  }

  subscribe(listener: RecordingListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): RecordingSnapshot {
    return this.snapshot
  }

  start(): void {
    if (this.status === 'recording') return
    this.resetInternal()
    this.status = 'recording'
    this.segmentStartMs = this.clock.now()
    this.startTimer()
    this.emit()
  }

  pause(): void {
    if (this.status !== 'recording') return
    const nowElapsed = this.currentElapsedMs()
    this.finalizeOpenNotes(nowElapsed)
    this.accumulatedMs = nowElapsed
    this.status = 'paused'
    this.stopTimer()
    this.emit()
  }

  resume(): void {
    if (this.status !== 'paused') return
    this.status = 'recording'
    this.segmentStartMs = this.clock.now()
    this.startTimer()
    this.emit()
  }

  /**
   * Stops recording, finalizes any open notes cleanly, and returns the
   * immutable sorted event list + total duration in milliseconds.
   */
  stop(): CompletedRecordingData {
    if (this.status === 'idle') {
      return { durationMs: 0, events: [] }
    }
    const finalElapsed = this.currentElapsedMs()
    this.finalizeOpenNotes(finalElapsed)

    const events = [...this.recordedEvents].sort(
      (a, b) => a.startTimeMs - b.startTimeMs || a.midi - b.midi,
    )
    const maxEventEnd = events.reduce(
      (max, ev) => Math.max(max, ev.startTimeMs + ev.durationMs),
      0,
    )
    const durationMs = Math.max(Math.round(finalElapsed), Math.round(maxEventEnd))

    this.resetInternal()
    this.emit()
    return { durationMs, events }
  }

  discard(): void {
    if (this.status === 'idle') return
    this.resetInternal()
    this.emit()
  }

  /** Safely closes any held notes if the browser window loses focus during recording. */
  handleWindowBlur(): void {
    if (this.status !== 'recording' || this.openNotes.size === 0) return
    this.finalizeOpenNotes(this.currentElapsedMs())
    this.emit()
  }

  /** Receives raw note-on / note-off events from PianoController. */
  readonly handleNoteEvent = (event: PianoNoteStreamEvent): void => {
    if (this.status !== 'recording') return
    if (!isUserPianoInputSource(event.source)) return
    if (!isValidMidi(event.midi)) return

    const key = `${event.source}:${event.midi}`
    const elapsed = this.currentElapsedMs()

    if (event.type === 'note-on') {
      // Ignore duplicate note-on for the same (source, midi) while already held.
      if (this.openNotes.has(key)) return
      this.eventCounter += 1
      this.openNotes.set(key, {
        id: `rec-ev-${this.eventCounter}`,
        midi: event.midi,
        startTimeMs: Math.round(elapsed),
        velocity: clampVelocity(event.velocity),
      })
      this.emit()
    } else {
      const open = this.openNotes.get(key)
      if (!open) return
      this.openNotes.delete(key)
      const durationMs = Math.max(MIN_NOTE_DURATION_MS, Math.round(elapsed - open.startTimeMs))
      this.recordedEvents.push({
        id: open.id,
        midi: open.midi,
        startTimeMs: open.startTimeMs,
        durationMs,
        velocity: open.velocity,
      })
      this.emit()
    }
  }

  dispose(): void {
    this.resetInternal()
    this.listeners.clear()
  }

  private currentElapsedMs(): number {
    if (this.status === 'recording') {
      return this.accumulatedMs + Math.max(0, this.clock.now() - this.segmentStartMs)
    }
    return this.accumulatedMs
  }

  private finalizeOpenNotes(atElapsedMs: number): void {
    for (const open of this.openNotes.values()) {
      const durationMs = Math.max(MIN_NOTE_DURATION_MS, Math.round(atElapsedMs - open.startTimeMs))
      this.recordedEvents.push({
        id: open.id,
        midi: open.midi,
        startTimeMs: open.startTimeMs,
        durationMs,
        velocity: open.velocity,
      })
    }
    this.openNotes.clear()
  }

  private resetInternal(): void {
    this.stopTimer()
    this.status = 'idle'
    this.accumulatedMs = 0
    this.segmentStartMs = 0
    this.eventCounter = 0
    this.openNotes.clear()
    this.recordedEvents = []
  }

  private startTimer(): void {
    if (this.timerId !== null) return
    this.timerId = this.clock.setInterval(() => this.emit(), UI_TICK_MS)
  }

  private stopTimer(): void {
    if (this.timerId === null) return
    this.clock.clearInterval(this.timerId)
    this.timerId = null
  }

  private buildSnapshot(): RecordingSnapshot {
    return {
      status: this.status,
      elapsedMs: Math.round(this.currentElapsedMs()),
      activeNoteCount: this.openNotes.size,
      recordedEventCount: this.recordedEvents.length + this.openNotes.size,
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }
}
