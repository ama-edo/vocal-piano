import { create } from 'zustand'
import { DEFAULT_VOLUME } from '../engines/audio/AudioEngine'
import type { AudioState, AudioStatus } from '../types/audio'
import type { PianoRange } from '../types/piano'
import { clampOctaveRange, createOctaveRange } from '../utils/pianoLayout'

export const DEFAULT_START_OCTAVE = 3
export const DEFAULT_OCTAVE_COUNT = 3 // C3–C6

export interface PianoState {
  startOctave: number
  octaveCount: number
  /** MIDI numbers currently pressed (visual state only). */
  activeNotes: ReadonlySet<number>
  /** Linear volume 0–1. */
  volume: number
  audioStatus: AudioStatus
  audioError: string | null

  setNoteActive(midi: number, active: boolean): void
  clearActiveNotes(): void
  setVolume(volume: number): void
  setStartOctave(startOctave: number): void
  setOctaveCount(octaveCount: number): void
  shiftOctave(delta: number): void
  setAudioState(state: AudioState): void
}

export const usePianoStore = create<PianoState>()((set) => ({
  startOctave: DEFAULT_START_OCTAVE,
  octaveCount: DEFAULT_OCTAVE_COUNT,
  activeNotes: new Set<number>(),
  volume: DEFAULT_VOLUME,
  audioStatus: 'idle',
  audioError: null,

  setNoteActive: (midi, active) =>
    set((state) => {
      if (state.activeNotes.has(midi) === active) return state
      const activeNotes = new Set(state.activeNotes)
      if (active) activeNotes.add(midi)
      else activeNotes.delete(midi)
      return { activeNotes }
    }),

  clearActiveNotes: () => set({ activeNotes: new Set<number>() }),

  setVolume: (volume) => set({ volume: Math.min(Math.max(volume, 0), 1) }),

  setStartOctave: (startOctave) =>
    set((state) => clampOctaveRange(startOctave, state.octaveCount)),

  setOctaveCount: (octaveCount) =>
    set((state) => clampOctaveRange(state.startOctave, octaveCount)),

  shiftOctave: (delta) =>
    set((state) => clampOctaveRange(state.startOctave + delta, state.octaveCount)),

  setAudioState: ({ status, error }) => set({ audioStatus: status, audioError: error }),
}))

/** Derived visible range. Returns a new object: select primitives in components. */
export function selectPianoRange(state: Pick<PianoState, 'startOctave' | 'octaveCount'>): PianoRange {
  return createOctaveRange(state.startOctave, state.octaveCount)
}
