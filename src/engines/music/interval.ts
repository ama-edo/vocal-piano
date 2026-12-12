import type { PitchClass } from '../../types/music'

/** Wraps any integer into the 0–11 pitch-class range. */
export function normalizePitchClass(value: number): PitchClass {
  return ((Math.round(value) % 12) + 12) % 12
}

/** Ascending interval in semitones from one pitch class to another (0–11). */
export function pitchClassInterval(from: PitchClass, to: PitchClass): number {
  return normalizePitchClass(to - from)
}

/**
 * Smallest signed distance between pitch classes, in the range -6…5.
 * Used to measure accidentals (e.g. +1 = sharp, -1 = flat).
 */
export function signedPitchClassDistance(from: PitchClass, to: PitchClass): number {
  const up = pitchClassInterval(from, to)
  return up >= 6 ? up - 12 : up
}

export function transposePitchClass(pitchClass: PitchClass, semitones: number): PitchClass {
  return normalizePitchClass(pitchClass + semitones)
}

/** Interval in semitones between two MIDI pitches (positive = ascending). */
export function semitonesBetween(fromMidi: number, toMidi: number): number {
  return toMidi - fromMidi
}

/** Common interval names by semitone size (within one octave). */
export const INTERVAL_NAMES: readonly string[] = [
  'Perfect Unison',
  'Minor 2nd',
  'Major 2nd',
  'Minor 3rd',
  'Major 3rd',
  'Perfect 4th',
  'Tritone',
  'Perfect 5th',
  'Minor 6th',
  'Major 6th',
  'Minor 7th',
  'Major 7th',
]

export function getIntervalName(semitones: number): string {
  const octaves = Math.floor(Math.abs(semitones) / 12)
  const simple = Math.abs(semitones) % 12
  if (simple === 0 && octaves > 0) return octaves === 1 ? 'Perfect Octave' : `${octaves} Octaves`
  const name = INTERVAL_NAMES[simple]
  return octaves > 0 ? `${name} + ${octaves} octave${octaves > 1 ? 's' : ''}` : name
}
