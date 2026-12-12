export type IntervalDirection = 'ascending' | 'descending'
export type IntervalDirectionMode = 'ascending' | 'descending' | 'mixed'

export interface IntervalDefinition {
  semitones: number
  name: string
  shortName: string
}

/** All 13 common intervals from Unison to Octave (Phase 4 §9). */
export const INTERVAL_DEFINITIONS: readonly IntervalDefinition[] = [
  { semitones: 0, name: 'Unison', shortName: 'P1' },
  { semitones: 1, name: 'Minor 2nd', shortName: 'm2' },
  { semitones: 2, name: 'Major 2nd', shortName: 'M2' },
  { semitones: 3, name: 'Minor 3rd', shortName: 'm3' },
  { semitones: 4, name: 'Major 3rd', shortName: 'M3' },
  { semitones: 5, name: 'Perfect 4th', shortName: 'P4' },
  { semitones: 6, name: 'Tritone', shortName: 'TT' },
  { semitones: 7, name: 'Perfect 5th', shortName: 'P5' },
  { semitones: 8, name: 'Minor 6th', shortName: 'm6' },
  { semitones: 9, name: 'Major 6th', shortName: 'M6' },
  { semitones: 10, name: 'Minor 7th', shortName: 'm7' },
  { semitones: 11, name: 'Major 7th', shortName: 'M7' },
  { semitones: 12, name: 'Octave', shortName: 'P8' },
]

export const CHORD_QUALITIES = ['major', 'minor', 'diminished', 'augmented'] as const
export type ChordQuality = (typeof CHORD_QUALITIES)[number]

export interface ChordDefinition {
  quality: ChordQuality
  name: string
  intervals: readonly [number, number, number]
}

/** Initial 4 triad qualities (Phase 4 §9). */
export const CHORD_DEFINITIONS: readonly ChordDefinition[] = [
  { quality: 'major', name: 'Major', intervals: [0, 4, 7] },
  { quality: 'minor', name: 'Minor', intervals: [0, 3, 7] },
  { quality: 'diminished', name: 'Diminished', intervals: [0, 3, 6] },
  { quality: 'augmented', name: 'Augmented', intervals: [0, 4, 8] },
]

export interface IntervalQuestion {
  rootMidi: number
  targetMidi: number
  semitones: number
  direction: IntervalDirection
  intervalName: string
}

export interface ChordQuestion {
  rootMidi: number
  midis: readonly [number, number, number]
  quality: ChordQuality
  chordName: string
}

export interface EarTrainingStats {
  intervalCorrect: number
  intervalTotal: number
  chordCorrect: number
  chordTotal: number
  streak: number
  bestStreak: number
}

export const DEFAULT_EAR_TRAINING_STATS: EarTrainingStats = {
  intervalCorrect: 0,
  intervalTotal: 0,
  chordCorrect: 0,
  chordTotal: 0,
  streak: 0,
  bestStreak: 0,
}

export interface GenerateIntervalOptions {
  directionMode?: IntervalDirectionMode
  /** Lowest allowed root MIDI (default C4 = 60). */
  minRootMidi?: number
  /** Highest allowed root MIDI (default C5 = 72). */
  maxRootMidi?: number
  /** Injectable RNG [0, 1) for deterministic tests. */
  rng?: () => number
}

export interface GenerateChordOptions {
  minRootMidi?: number
  maxRootMidi?: number
  rng?: () => number
}

function pickIndex(length: number, rng: () => number): number {
  const value = rng()
  const clamped = Math.min(Math.max(value, 0), 0.999999)
  return Math.floor(clamped * length)
}

/** Generates a random interval ear-training question (ascending or descending). */
export function generateIntervalQuestion(
  options: GenerateIntervalOptions = {},
): IntervalQuestion {
  const rng = options.rng ?? Math.random
  const minRoot = options.minRootMidi ?? 60 // C4
  const maxRoot = options.maxRootMidi ?? 72 // C5
  const directionMode = options.directionMode ?? 'ascending'

  const def = INTERVAL_DEFINITIONS[pickIndex(INTERVAL_DEFINITIONS.length, rng)]
  const direction: IntervalDirection =
    directionMode === 'mixed'
      ? rng() < 0.5
        ? 'ascending'
        : 'descending'
      : directionMode

  const rootSpan = Math.max(1, maxRoot - minRoot + 1)
  const rootMidi = minRoot + pickIndex(rootSpan, rng)
  const targetMidi =
    direction === 'ascending' ? rootMidi + def.semitones : rootMidi - def.semitones

  return {
    rootMidi,
    targetMidi,
    semitones: def.semitones,
    direction,
    intervalName: def.name,
  }
}

/** Generates a random triad chord ear-training question. */
export function generateChordQuestion(options: GenerateChordOptions = {}): ChordQuestion {
  const rng = options.rng ?? Math.random
  const minRoot = options.minRootMidi ?? 55 // G3
  const maxRoot = options.maxRootMidi ?? 67 // G4

  const def = CHORD_DEFINITIONS[pickIndex(CHORD_DEFINITIONS.length, rng)]
  const rootSpan = Math.max(1, maxRoot - minRoot + 1)
  const rootMidi = minRoot + pickIndex(rootSpan, rng)

  return {
    rootMidi,
    midis: [
      rootMidi + def.intervals[0],
      rootMidi + def.intervals[1],
      rootMidi + def.intervals[2],
    ],
    quality: def.quality,
    chordName: def.name,
  }
}

export function checkIntervalAnswer(question: IntervalQuestion, selectedSemitones: number): boolean {
  return question.semitones === selectedSemitones
}

export function checkChordAnswer(question: ChordQuestion, selectedQuality: ChordQuality): boolean {
  return question.quality === selectedQuality
}
