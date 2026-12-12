import { create } from 'zustand'
import { DEFAULT_VOLUME } from '../engines/audio/AudioEngine'
import {
  DEFAULT_PIANO_RANGE_CONFIG,
  isValidPianoRangeConfig,
  loadPianoRangeConfig,
  savePianoRangeConfig,
} from '../services/settingsStorage'
import type { AudioState, AudioStatus } from '../types/audio'
import type { PianoRange } from '../types/piano'
import type { PianoRangeConfig } from '../types/settings'
import { clampOctaveRange, createOctaveRange } from '../utils/pianoLayout'

export const DEFAULT_START_OCTAVE = DEFAULT_PIANO_RANGE_CONFIG.startOctave
export const DEFAULT_OCTAVE_COUNT =
  DEFAULT_PIANO_RANGE_CONFIG.endOctave - DEFAULT_PIANO_RANGE_CONFIG.startOctave // C3–C6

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
  /** Sets the visible range when valid (C1–C8, endOctave > startOctave); returns false if rejected. */
  setPianoRange(range: PianoRangeConfig): boolean
  resetPianoRange(): void
  shiftOctave(delta: number): void
  setAudioState(state: AudioState): void
}

const initialPianoRange = loadPianoRangeConfig()

export const usePianoStore = create<PianoState>()((set) => ({
  startOctave: initialPianoRange.startOctave,
  octaveCount: initialPianoRange.endOctave - initialPianoRange.startOctave,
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

  setPianoRange: (range) => {
    if (!isValidPianoRangeConfig(range)) return false
    set({
      startOctave: range.startOctave,
      octaveCount: range.endOctave - range.startOctave,
    })
    return true
  },

  resetPianoRange: () =>
    set({
      startOctave: DEFAULT_START_OCTAVE,
      octaveCount: DEFAULT_OCTAVE_COUNT,
    }),

  shiftOctave: (delta) =>
    set((state) => clampOctaveRange(state.startOctave + delta, state.octaveCount)),

  setAudioState: ({ status, error }) => set({ audioStatus: status, audioError: error }),
}))

export function toPianoRangeConfig(
  state: Pick<PianoState, 'startOctave' | 'octaveCount'>,
): PianoRangeConfig {
  return {
    startOctave: state.startOctave,
    endOctave: state.startOctave + state.octaveCount,
  }
}

// Persist only the visible octave range; never persist activeNotes or audioStatus.
usePianoStore.subscribe((state, previous) => {
  if (state.startOctave !== previous.startOctave || state.octaveCount !== previous.octaveCount) {
    savePianoRangeConfig(toPianoRangeConfig(state))
  }
})

/** Derived visible range. Returns a new object: select primitives in components. */
export function selectPianoRange(state: Pick<PianoState, 'startOctave' | 'octaveCount'>): PianoRange {
  return createOctaveRange(state.startOctave, state.octaveCount)
}
