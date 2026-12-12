/**
 * Music theory domain types (Phase 2). Pure data — no React, no audio.
 */

/** Integer pitch class 0–11 (C = 0, C#/Db = 1, … B = 11). */
export type PitchClass = number

/** The 12 chromatic tonic options (sharp names; flats via spelling preference). */
export const TONICS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type Tonic = (typeof TONICS)[number]

export const SCALE_TYPES = ['major', 'natural-minor'] as const
export type ScaleType = (typeof SCALE_TYPES)[number]

/** Effective solfege convention applied to a key. */
export type SolfegeConvention = 'major' | 'la-based' | 'do-based'

/** User-selectable convention for minor keys (major keys always use 'major'). */
export const MINOR_SOLFEGE_CONVENTIONS = ['la-based', 'do-based'] as const
export type MinorSolfegeConvention = (typeof MINOR_SOLFEGE_CONVENTIONS)[number]

export const ACCIDENTAL_PREFERENCES = ['auto', 'sharp', 'flat'] as const
export type AccidentalPreference = (typeof ACCIDENTAL_PREFERENCES)[number]

export const NOTE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
export type NoteLetter = (typeof NOTE_LETTERS)[number]

/** A pitch class with a specific spelling, e.g. F# = { letter: 'F', accidental: 1 }. */
export interface SpelledNote {
  letter: NoteLetter
  /** Semitones relative to the natural letter: -2 = bb, -1 = b, 0, 1 = #, 2 = ##. */
  accidental: number
  pitchClass: PitchClass
}

/** Note information generated from a MIDI number. */
export interface MusicalNote {
  midi: number
  pitchClass: PitchClass
  /** Spelled name with octave, e.g. "Db4". */
  noteName: string
  /** Octave of the spelled note (scientific pitch notation). */
  octave: number
  frequency: number
}

export interface MusicKeyConfig {
  tonic: Tonic
  scaleType: ScaleType
  /** MIDI of the normal-octave Do. Snapped to Do's pitch class during resolution. */
  referenceDoMidi: number
  accidentalPreference: AccidentalPreference
  /** Used only when scaleType is 'natural-minor'. */
  minorSolfegeConvention: MinorSolfegeConvention
}

/** Fully calculated key context, reused for every note lookup. */
export interface ResolvedKey {
  config: MusicKeyConfig
  tonic: SpelledNote
  scaleType: ScaleType
  /** Seven spelled scale degrees starting at the tonic. */
  scale: readonly SpelledNote[]
  /** Spelling of every pitch class (index = pitch class) in this key. */
  spellings: readonly SpelledNote[]
  solfegeConvention: SolfegeConvention
  /** The note sung as "Do" (tonic, or relative major tonic for la-based minor). */
  doNote: SpelledNote
  /** MIDI of the normal-octave Do after snapping to Do's pitch class. */
  referenceDoMidi: number
}

/** Musical interpretation of a single pitch inside a key (piano key labels). */
export interface PianoKeyMusicInfo {
  midi: number
  pitchClass: PitchClass
  /** Spelled name with octave, e.g. "F#4". */
  noteName: string
  /** Spelled name without octave, e.g. "F#". */
  pitchName: string
  spelling: SpelledNote
  solfege: string
  /** Scale degree 1–7 relative to the tonic (letter-based for chromatic notes). */
  degree: number
  /** Movable-Do numeric notation 1–7 (1 = Do). */
  numericNotation: number
  /** 0 = diatonic; +1 raised / -1 lowered relative to the scale degree. */
  alteration: number
  /** Octaves relative to the reference Do: <0 lower, 0 normal, >0 higher. */
  octavePosition: number
  isDiatonic: boolean
  isTonic: boolean
  frequency: number
}
