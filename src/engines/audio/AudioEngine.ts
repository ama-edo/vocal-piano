import type {
  AudioEngineDependencies,
  AudioState,
  AudioStateListener,
  PianoAudioEngine,
  SamplerDriver,
} from './audioTypes'

export const DEFAULT_VOLUME = 0.8
export const DEFAULT_VELOCITY = 0.8

/** Maps a linear 0–1 volume to decibels (0 → silent). */
export function volumeToDecibels(volume: number): number {
  const clamped = clamp01(volume)
  return clamped === 0 ? -Infinity : 20 * Math.log10(clamped)
}

function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0
  return Math.min(Math.max(value, 0), 1)
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === 'string' && error) return error
  return 'Unable to load piano samples.'
}

/**
 * Framework-independent piano audio engine.
 *
 * - Lazily initialises (after a user gesture) and loads the sampler once.
 * - Tracks active notes so a held note is never triggered twice.
 * - Publishes loading state to subscribers (React syncs it into Zustand).
 */
export class AudioEngine implements PianoAudioEngine {
  private readonly deps: AudioEngineDependencies
  private sampler: SamplerDriver | null = null
  private state: AudioState = { status: 'idle', error: null }
  private initPromise: Promise<void> | null = null
  /** Incremented on dispose so stale in-flight loads are discarded. */
  private generation = 0
  private volume = DEFAULT_VOLUME
  private readonly activeNotes = new Set<string>()
  private readonly listeners = new Set<AudioStateListener>()

  constructor(deps: AudioEngineDependencies) {
    this.deps = deps
  }

  getState(): AudioState {
    return this.state
  }

  isReady(): boolean {
    return this.state.status === 'ready' && this.sampler !== null
  }

  subscribe(listener: AudioStateListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Starts the audio context and loads samples. Safe to call repeatedly:
   * concurrent calls share one load, and a failed load can be retried.
   * Never rejects — failures are reported through the `error` state.
   */
  initialize(): Promise<void> {
    if (this.isReady()) return Promise.resolve()
    if (!this.initPromise) {
      this.initPromise = this.load(this.generation)
    }
    return this.initPromise
  }

  private async load(generation: number): Promise<void> {
    this.setState({ status: 'loading', error: null })
    let sampler: SamplerDriver | null = null
    try {
      await this.deps.startContext()
      sampler = await this.deps.createSampler()
      await sampler.load()
      if (generation !== this.generation) {
        sampler.dispose()
        return
      }
      sampler.setVolume(volumeToDecibels(this.volume))
      this.sampler = sampler
      this.setState({ status: 'ready', error: null })
    } catch (error) {
      sampler?.dispose()
      if (generation !== this.generation) return
      this.initPromise = null
      this.setState({ status: 'error', error: toErrorMessage(error) })
    }
  }

  /** Returns true when the note was actually triggered. */
  playNote(note: string, velocity: number = DEFAULT_VELOCITY): boolean {
    if (!this.isReady() || !this.sampler) return false
    if (this.activeNotes.has(note)) return false
    try {
      this.sampler.triggerAttack(note, clamp01(velocity))
      this.activeNotes.add(note)
      return true
    } catch (error) {
      console.error(`[AudioEngine] Failed to play ${note}`, error)
      return false
    }
  }

  /** Returns true when an active note was released. */
  releaseNote(note: string): boolean {
    if (!this.activeNotes.delete(note)) return false
    try {
      this.sampler?.triggerRelease(note)
    } catch (error) {
      console.error(`[AudioEngine] Failed to release ${note}`, error)
    }
    return true
  }

  releaseAll(): void {
    this.activeNotes.clear()
    try {
      this.sampler?.releaseAll()
    } catch (error) {
      console.error('[AudioEngine] Failed to release all notes', error)
    }
  }

  setVolume(volume: number): void {
    this.volume = clamp01(volume)
    this.sampler?.setVolume(volumeToDecibels(this.volume))
  }

  getVolume(): number {
    return this.volume
  }

  getActiveNotes(): string[] {
    return [...this.activeNotes]
  }

  dispose(): void {
    this.generation += 1
    this.releaseAll()
    this.sampler?.dispose()
    this.sampler = null
    this.initPromise = null
    this.setState({ status: 'idle', error: null })
  }

  private setState(next: AudioState): void {
    if (next.status === this.state.status && next.error === this.state.error) return
    this.state = next
    for (const listener of this.listeners) listener(next)
  }
}
