import type { AudioState } from '../../types/audio'
import type { InputSourceId } from '../../types/piano'
import { midiToAudioNote } from '../audio/audioNote'
import { DEFAULT_VELOCITY } from '../audio/AudioEngine'
import { ActiveNoteTracker } from '../keyboard/ActiveNoteTracker'

/** Subset of the audio engine the controller depends on. */
export interface PianoAudioPort {
  getState(): AudioState
  initialize(): Promise<void>
  playNote(note: string, velocity?: number): boolean
  releaseNote(note: string): boolean
  releaseAll(): void
}

export interface PianoControllerOptions {
  audio: PianoAudioPort
  /** Notified when a key's visual pressed state changes. */
  onActiveChange(midi: number, active: boolean): void
  velocity?: number
  /** Start loading audio on the first key press (it is a user gesture). */
  autoInitialize?: boolean
}

/**
 * Single entry point for every input source (pointer, touch, keyboard).
 * Merges sources via ActiveNoteTracker, drives the audio engine and reports
 * visual state changes. Contains no React code.
 */
export class PianoController {
  private readonly audio: PianoAudioPort
  private readonly onActiveChange: (midi: number, active: boolean) => void
  private readonly velocity: number
  private readonly autoInitialize: boolean
  private readonly tracker = new ActiveNoteTracker()

  constructor(options: PianoControllerOptions) {
    this.audio = options.audio
    this.onActiveChange = options.onActiveChange
    this.velocity = options.velocity ?? DEFAULT_VELOCITY
    this.autoInitialize = options.autoInitialize ?? true
  }

  noteOn(midi: number, source: InputSourceId, velocity?: number): void {
    if (!this.tracker.press(midi, source)) return
    this.onActiveChange(midi, true)

    const { status } = this.audio.getState()
    if (status === 'ready') {
      this.audio.playNote(midiToAudioNote(midi), velocity ?? this.velocity)
    } else if (status === 'idle' && this.autoInitialize) {
      void this.audio.initialize()
    }
  }

  noteOff(midi: number, source: InputSourceId): void {
    if (!this.tracker.release(midi, source)) return
    this.onActiveChange(midi, false)
    this.audio.releaseNote(midiToAudioNote(midi))
  }

  /** Releases everything held by one source (e.g. a lifted finger). */
  releaseSource(source: InputSourceId): void {
    for (const midi of this.tracker.releaseSource(source)) {
      this.onActiveChange(midi, false)
      this.audio.releaseNote(midiToAudioNote(midi))
    }
  }

  releaseAll(): void {
    for (const midi of this.tracker.releaseAll()) {
      this.onActiveChange(midi, false)
    }
    this.audio.releaseAll()
  }

  isActive(midi: number): boolean {
    return this.tracker.isActive(midi)
  }
}
