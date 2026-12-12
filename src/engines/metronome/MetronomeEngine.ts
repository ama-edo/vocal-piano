import { clamp01, clampTempoBpm, isValidTimeSignature } from '../song/SongEngine'
import type { TimeSignature } from '../../types/song'
import { DEFAULT_TEMPO_BPM, DEFAULT_TIME_SIGNATURE } from '../../types/song'

export interface MetronomeAudioPort {
  ensureReady(): Promise<boolean>
  playClick(isAccent: boolean, volume: number): void
}

export interface MetronomeClock {
  now(): number
  setInterval(callback: () => void, ms: number): ReturnType<typeof setInterval>
  clearInterval(id: ReturnType<typeof setInterval>): void
}

export interface MetronomeSnapshot {
  isRunning: boolean
  bpm: number
  timeSignature: TimeSignature
  /** 0 when stopped; 1..beatsPerMeasure while active. */
  currentBeat: number
  measureCount: number
  volume: number
  countInEnabled: boolean
  isCountingIn: boolean
  syncWithPlayback: boolean
}

export type MetronomeListener = (snapshot: MetronomeSnapshot) => void

const SCHEDULER_TICK_MS = 10

const DEFAULT_CLOCK: MetronomeClock = {
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
  setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
  clearInterval: (id) => globalThis.clearInterval(id),
}

/**
 * Framework-independent metronome engine with drift-free beat scheduling,
 * configurable BPM/time signature/volume, count-in support, and playback sync.
 */
export class MetronomeEngine {
  private readonly audio: MetronomeAudioPort
  private readonly clock: MetronomeClock
  private readonly listeners = new Set<MetronomeListener>()

  private isRunning = false
  private bpm = DEFAULT_TEMPO_BPM
  private timeSignature: TimeSignature = { ...DEFAULT_TIME_SIGNATURE }
  private currentBeat = 0
  private measureCount = 0
  private volume = 0.7
  private countInEnabled = false
  private isCountingIn = false
  private syncWithPlayback = false

  private timerId: ReturnType<typeof setInterval> | null = null
  private nextBeatMs = 0
  private generation = 0
  private countInResolve: ((completed: boolean) => void) | null = null
  private countInBeatsRemaining = 0
  private snapshot: MetronomeSnapshot

  constructor(audio: MetronomeAudioPort, clock: MetronomeClock = DEFAULT_CLOCK) {
    this.audio = audio
    this.clock = clock
    this.snapshot = this.buildSnapshot()
  }

  subscribe(listener: MetronomeListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): MetronomeSnapshot {
    return this.snapshot
  }

  async start(): Promise<void> {
    if (this.isRunning && !this.isCountingIn) return
    this.cancelCountIn(false)

    const gen = ++this.generation
    const ready = await this.audio.ensureReady()
    if (!ready || gen !== this.generation) return

    this.isRunning = true
    this.isCountingIn = false
    this.currentBeat = 0
    this.measureCount = 0
    this.nextBeatMs = this.clock.now()
    this.fireNextBeat()
    this.startTimer()
  }

  stop(): void {
    this.generation += 1
    this.cancelCountIn(false)
    this.stopTimer()
    this.isRunning = false
    this.isCountingIn = false
    this.currentBeat = 0
    this.emit()
  }

  /**
   * Plays one full measure of count-in clicks before song playback begins.
   * Resolves `true` when the count-in finishes, or `false` if stopped early.
   */
  async runCountIn(bpm?: number, timeSignature?: TimeSignature): Promise<boolean> {
    this.stop()
    if (bpm !== undefined) this.bpm = clampTempoBpm(bpm)
    if (timeSignature && isValidTimeSignature(timeSignature)) {
      this.timeSignature = { ...timeSignature }
    }

    const gen = ++this.generation
    const ready = await this.audio.ensureReady()
    if (!ready || gen !== this.generation) return false

    return new Promise<boolean>((resolve) => {
      this.countInResolve = resolve
      this.isRunning = true
      this.isCountingIn = true
      this.currentBeat = 0
      this.measureCount = 0
      this.countInBeatsRemaining = this.timeSignature.beatsPerMeasure
      this.nextBeatMs = this.clock.now()
      this.fireNextBeat()
      this.startTimer()
    })
  }

  /**
   * Fires a single synchronized beat click (used by PlaybackEngine when
   * `syncWithPlayback` is enabled so there is zero drift between song & click).
   */
  triggerSyncedBeat(beatInMeasure: number, timeSignature?: TimeSignature): void {
    if (timeSignature && isValidTimeSignature(timeSignature)) {
      this.timeSignature = { ...timeSignature }
    }
    const clampedBeat = ((beatInMeasure - 1) % this.timeSignature.beatsPerMeasure) + 1
    this.currentBeat = clampedBeat
    this.audio.playClick(clampedBeat === 1, this.volume)
    this.emit()
  }

  clearSyncedBeat(): void {
    if (this.isRunning) return
    if (this.currentBeat !== 0) {
      this.currentBeat = 0
      this.emit()
    }
  }

  setBpm(bpm: number): void {
    const next = clampTempoBpm(bpm)
    if (next === this.bpm) return
    this.bpm = next
    this.emit()
  }

  setTimeSignature(timeSignature: TimeSignature): void {
    if (!isValidTimeSignature(timeSignature)) return
    this.timeSignature = { ...timeSignature }
    if (this.currentBeat > this.timeSignature.beatsPerMeasure) {
      this.currentBeat = 1
    }
    this.emit()
  }

  setVolume(volume: number): void {
    const next = clamp01(volume, 0.7)
    if (next === this.volume) return
    this.volume = next
    this.emit()
  }

  setCountInEnabled(enabled: boolean): void {
    if (this.countInEnabled === enabled) return
    this.countInEnabled = enabled
    this.emit()
  }

  setSyncWithPlayback(enabled: boolean): void {
    if (this.syncWithPlayback === enabled) return
    this.syncWithPlayback = enabled
    this.emit()
  }

  dispose(): void {
    this.stop()
    this.listeners.clear()
  }

  private beatIntervalMs(): number {
    return (60 / this.bpm) * 1000
  }

  private startTimer(): void {
    if (this.timerId !== null) return
    this.timerId = this.clock.setInterval(this.onTick, SCHEDULER_TICK_MS)
  }

  private stopTimer(): void {
    if (this.timerId === null) return
    this.clock.clearInterval(this.timerId)
    this.timerId = null
  }

  private readonly onTick = (): void => {
    if (!this.isRunning) return
    const now = this.clock.now()
    if (now + 1 < this.nextBeatMs) return

    if (this.isCountingIn && this.countInBeatsRemaining <= 0) {
      this.stopTimer()
      this.isRunning = false
      this.isCountingIn = false
      this.currentBeat = 0
      this.cancelCountIn(true)
      this.emit()
      return
    }

    this.fireNextBeat()
  }

  private fireNextBeat(): void {
    const nextBeat = (this.currentBeat % this.timeSignature.beatsPerMeasure) + 1
    if (nextBeat === 1) this.measureCount += 1
    this.currentBeat = nextBeat
    this.nextBeatMs += this.beatIntervalMs()
    if (this.isCountingIn) {
      this.countInBeatsRemaining -= 1
    }
    this.audio.playClick(nextBeat === 1, this.volume)
    this.emit()
  }

  private cancelCountIn(completed: boolean): void {
    const resolve = this.countInResolve
    this.countInResolve = null
    this.countInBeatsRemaining = 0
    if (resolve) resolve(completed)
  }

  private buildSnapshot(): MetronomeSnapshot {
    return {
      isRunning: this.isRunning,
      bpm: this.bpm,
      timeSignature: { ...this.timeSignature },
      currentBeat: this.currentBeat,
      measureCount: this.measureCount,
      volume: this.volume,
      countInEnabled: this.countInEnabled,
      isCountingIn: this.isCountingIn,
      syncWithPlayback: this.syncWithPlayback,
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }
}
