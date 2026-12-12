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

export interface PianoNoteStreamEvent {
  type: 'note-on' | 'note-off'
  midi: number
  source: InputSourceId
  velocity: number
}

export type PianoNoteEventListener = (event: PianoNoteStreamEvent) => void

/** True only for live user piano input (mouse, touch/pointer, computer keyboard). */
export function isUserPianoInputSource(source: InputSourceId): boolean {
  return source.startsWith('pointer:') || source.startsWith('keyboard:')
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
  private readonly noteEventListeners = new Set<PianoNoteEventListener>()

  constructor(options: PianoControllerOptions) {
    this.audio = options.audio
    this.onActiveChange = options.onActiveChange
    this.velocity = options.velocity ?? DEFAULT_VELOCITY
    this.autoInitialize = options.autoInitialize ?? true
  }

  /** Subscribes to raw per-source note-on/note-off events (used by PianoRecordingEngine). */
  subscribeNoteEvents(listener: PianoNoteEventListener): () => void {
    this.noteEventListeners.add(listener)
    return () => {
      this.noteEventListeners.delete(listener)
    }
  }

  noteOn(midi: number, source: InputSourceId, velocity?: number): void {
    const resolvedVelocity = velocity ?? this.velocity
    this.emitNoteEvent({ type: 'note-on', midi, source, velocity: resolvedVelocity })

    if (!this.tracker.press(midi, source)) return
    this.onActiveChange(midi, true)

    const { status } = this.audio.getState()
    if (status === 'ready') {
      this.audio.playNote(midiToAudioNote(midi), resolvedVelocity)
    } else if (status === 'idle' && this.autoInitialize) {
      void this.audio.initialize()
    }
  }

  noteOff(midi: number, source: InputSourceId): void {
    this.emitNoteEvent({ type: 'note-off', midi, source, velocity: 0 })

    if (!this.tracker.release(midi, source)) return
    this.onActiveChange(midi, false)
    this.audio.releaseNote(midiToAudioNote(midi))
  }

  /** Releases everything held by one source (e.g. a lifted finger). */
  releaseSource(source: InputSourceId): void {
    for (const midi of this.tracker.releaseSource(source)) {
      this.emitNoteEvent({ type: 'note-off', midi, source, velocity: 0 })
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

  private emitNoteEvent(event: PianoNoteStreamEvent): void {
    for (const listener of this.noteEventListeners) {
      listener(event)
    }
  }
}
