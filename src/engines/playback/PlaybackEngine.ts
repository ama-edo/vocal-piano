import { buildTimelineEvents, clampTempoBpm, getSongDurationBeats } from '../song/SongEngine'
import type { InputSourceId } from '../../types/piano'
import type { ScheduledMusicalEvent, Song } from '../../types/song'
import { DEFAULT_TEMPO_BPM } from '../../types/song'

export type PlaybackStatus = 'stopped' | 'playing' | 'paused'

export const MIN_PLAYBACK_SPEED = 0.5
export const MAX_PLAYBACK_SPEED = 1.5
export const DEFAULT_PLAYBACK_SPEED = 1.0

export interface PlaybackOutputPort {
  ensureAudioReady(): Promise<boolean>
  noteOn(midi: number, source: InputSourceId, velocity?: number): void
  noteOff(midi: number, source: InputSourceId): void
}

export interface PlaybackClock {
  now(): number
  setInterval(callback: () => void, ms: number): ReturnType<typeof setInterval>
  clearInterval(id: ReturnType<typeof setInterval>): void
}

export interface PlaybackSnapshot {
  status: PlaybackStatus
  songId: string | null
  soloPartId: string | null
  currentBeat: number
  totalBeats: number
  baseTempoBpm: number
  speedMultiplier: number
  effectiveBpm: number
  activeEvents: readonly ScheduledMusicalEvent[]
}

export type PlaybackListener = (snapshot: PlaybackSnapshot) => void

export interface PlaybackLoadOptions {
  soloPartId?: string | null
  speedMultiplier?: number
}

const TICK_INTERVAL_MS = 20
const EPSILON = 1e-6

function playbackSourceId(eventId: string): InputSourceId {
  return `playback:${eventId}`
}

function clampSpeed(speed: number): number {
  if (typeof speed !== 'number' || Number.isNaN(speed)) return DEFAULT_PLAYBACK_SPEED
  return Math.min(Math.max(speed, MIN_PLAYBACK_SPEED), MAX_PLAYBACK_SPEED)
}

const DEFAULT_CLOCK: PlaybackClock = {
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
  clearInterval: (id) => globalThis.clearInterval(id),
}

/**
 * Framework-independent melody & SATB playback scheduler.
 * Runs on a monotonic wall-clock timer (20 ms resolution) completely outside
 * React render cycles, driving `PlaybackOutputPort` (PianoController / AudioEngine).
 */
export class PlaybackEngine {
  private readonly output: PlaybackOutputPort
  private readonly clock: PlaybackClock
  private readonly listeners = new Set<PlaybackListener>()

  private status: PlaybackStatus = 'stopped'
  private songId: string | null = null
  private soloPartId: string | null = null
  private events: ScheduledMusicalEvent[] = []
  private totalBeats = 0
  private baseTempoBpm = DEFAULT_TEMPO_BPM
  private speedMultiplier = DEFAULT_PLAYBACK_SPEED
  private currentBeat = 0

  private timerId: ReturnType<typeof setInterval> | null = null
  private lastTickMs = 0
  private playGeneration = 0

  private readonly sounding = new Map<string, ScheduledMusicalEvent>()
  private readonly triggeredIds = new Set<string>()
  private snapshot: PlaybackSnapshot

  constructor(output: PlaybackOutputPort, clock: PlaybackClock = DEFAULT_CLOCK) {
    this.output = output
    this.clock = clock
    this.snapshot = this.buildSnapshot()
  }

  subscribe(listener: PlaybackListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): PlaybackSnapshot {
    return this.snapshot
  }

  /** Loads a song (or updates active tracks/tempo). Stops cleanly if switching songs. */
  load(song: Song, options: PlaybackLoadOptions = {}): void {
    const switchingSong = this.songId !== song.id
    if (switchingSong) {
      this.stopInternal(false)
    } else {
      this.releaseSoundingNotes()
    }

    this.songId = song.id
    this.soloPartId = options.soloPartId ?? null
    this.baseTempoBpm = clampTempoBpm(song.tempoBpm)
    if (options.speedMultiplier !== undefined) {
      this.speedMultiplier = clampSpeed(options.speedMultiplier)
    }
    this.totalBeats = getSongDurationBeats(song)
    this.events = buildTimelineEvents(song, {
      soloPartId: this.soloPartId,
      tempoBpm: this.effectiveBpm(),
    })

    if (this.currentBeat > this.totalBeats) {
      this.currentBeat = 0
      this.triggeredIds.clear()
    }
    this.emit()
  }

  /** Starts playback from the beginning (or resumes if paused). */
  async play(): Promise<void> {
    if (this.status === 'playing') return
    if (this.totalBeats <= 0 || this.events.length === 0) return

    const generation = ++this.playGeneration
    const ready = await this.output.ensureAudioReady()
    if (!ready || generation !== this.playGeneration) return

    if (this.currentBeat >= this.totalBeats - EPSILON) {
      this.currentBeat = 0
      this.triggeredIds.clear()
    }

    this.status = 'playing'
    this.lastTickMs = this.clock.now()
    this.processBeat(this.currentBeat)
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

  seek(beat: number): void {
    const clamped = Math.min(Math.max(beat, 0), this.totalBeats)
    this.releaseSoundingNotes()
    this.currentBeat = clamped
    this.triggeredIds.clear()
    // Mark events that already ended before the seek target as triggered.
    for (const event of this.events) {
      if (event.startBeat + event.durationBeats <= clamped + EPSILON) {
        this.triggeredIds.add(event.id)
      }
    }
    if (this.status === 'playing') {
      this.lastTickMs = this.clock.now()
      this.processBeat(this.currentBeat)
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

  dispose(): void {
    this.stopInternal(true)
    this.listeners.clear()
  }

  private effectiveBpm(): number {
    return Math.round(this.baseTempoBpm * this.speedMultiplier)
  }

  private startTimer(): void {
    if (this.timerId !== null) return
    this.timerId = this.clock.setInterval(this.onTick, TICK_INTERVAL_MS)
  }

  private stopTimer(): void {
    if (this.timerId === null) return
    this.clock.clearInterval(this.timerId)
    this.timerId = null
  }

  private readonly onTick = (): void => {
    if (this.status !== 'playing') return
    const now = this.clock.now()
    const elapsedSeconds = Math.max(0, (now - this.lastTickMs) / 1000)
    this.lastTickMs = now

    const deltaBeats = (elapsedSeconds * this.effectiveBpm()) / 60
    this.currentBeat = Math.min(this.currentBeat + deltaBeats, this.totalBeats)
    this.processBeat(this.currentBeat)

    if (this.currentBeat >= this.totalBeats - EPSILON && this.sounding.size === 0) {
      this.stopInternal(true)
      return
    }
    this.emit()
  }

  private processBeat(beat: number): void {
    // 1. Release finished notes first so repeated pitches re-trigger cleanly.
    for (const [id, event] of [...this.sounding]) {
      if (event.startBeat + event.durationBeats <= beat + EPSILON) {
        this.sounding.delete(id)
        this.output.noteOff(event.midi, playbackSourceId(id))
      }
    }

    // 2. Trigger newly reached notes.
    for (const event of this.events) {
      if (this.triggeredIds.has(event.id)) continue
      if (event.startBeat > beat + EPSILON) break
      this.triggeredIds.add(event.id)
      if (event.startBeat + event.durationBeats > beat + EPSILON) {
        this.sounding.set(event.id, event)
        this.output.noteOn(event.midi, playbackSourceId(event.id), event.velocity)
      }
    }
  }

  private releaseSoundingNotes(): void {
    for (const [id, event] of [...this.sounding]) {
      this.output.noteOff(event.midi, playbackSourceId(id))
    }
    this.sounding.clear()
  }

  private stopInternal(notify: boolean): void {
    this.playGeneration += 1
    this.stopTimer()
    this.releaseSoundingNotes()
    this.triggeredIds.clear()
    this.currentBeat = 0
    this.status = 'stopped'
    if (notify) this.emit()
  }

  private buildSnapshot(): PlaybackSnapshot {
    return {
      status: this.status,
      songId: this.songId,
      soloPartId: this.soloPartId,
      currentBeat: this.currentBeat,
      totalBeats: this.totalBeats,
      baseTempoBpm: this.baseTempoBpm,
      speedMultiplier: this.speedMultiplier,
      effectiveBpm: this.effectiveBpm(),
      activeEvents: [...this.sounding.values()],
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }
}
