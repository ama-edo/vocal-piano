/**
 * MIDI helpers. MIDI note numbers are the canonical pitch representation
 * (C4 = 60, A4 = 69) and are independent of any audio library naming.
 */
import type { AccidentalPreference } from '../../types/music'
import { formatSpelledMidi, spellPitchClass } from './spelling'

export const MIDI_MIN = 0
export const MIDI_MAX = 127

const NATURAL_OFFSETS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const NOTE_NAME_PATTERN = /^([A-Ga-g])(#{1,2}|b{1,2})?(-?\d+)$/
const BLACK_KEY_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

export function isValidMidi(midi: number): boolean {
  return Number.isInteger(midi) && midi >= MIDI_MIN && midi <= MIDI_MAX
}

export function assertMidi(midi: number): void {
  if (!isValidMidi(midi)) {
    throw new RangeError(`Invalid MIDI note number: ${midi}`)
  }
}

/** Pitch class 0–11 (C = 0). */
export function getPitchClass(midi: number): number {
  assertMidi(midi)
  return midi % 12
}

/** Scientific pitch notation octave of the MIDI number (C4 = 60). */
export function getOctave(midi: number): number {
  assertMidi(midi)
  return Math.floor(midi / 12) - 1
}

/**
 * Context-free note name, e.g. 61 → "C#4" (sharp) or "Db4" (flat).
 * Key-aware spelling lives in key.ts / solfege.ts.
 */
export function midiToNoteName(
  midi: number,
  preference: Exclude<AccidentalPreference, 'auto'> = 'sharp',
): string {
  return formatSpelledMidi(midi, spellPitchClass(getPitchClass(midi), preference))
}

/** Parses "C4", "F#3", "Bb2", "Cb4", "E#4", "F##4" into MIDI numbers. */
export function noteNameToMidi(noteName: string): number {
  const match = NOTE_NAME_PATTERN.exec(noteName.trim())
  if (!match) {
    throw new Error(`Invalid note name: "${noteName}"`)
  }
  const [, letter, accidentals = '', octaveText] = match
  const accidentalOffset = accidentals.startsWith('#') ? accidentals.length : -accidentals.length
  const midi = (Number(octaveText) + 1) * 12 + NATURAL_OFFSETS[letter.toUpperCase()] + accidentalOffset
  assertMidi(midi)
  return midi
}

export function isBlackKey(midi: number): boolean {
  return BLACK_KEY_PITCH_CLASSES.has(getPitchClass(midi))
}

/** MIDI number of the C that starts the given octave, e.g. 4 → 60. */
export function octaveStartMidi(octave: number): number {
  const midi = (octave + 1) * 12
  assertMidi(midi)
  return midi
}

/** MIDI number of `pitchClass` inside scientific `octave`, e.g. (7, 4) → G4 = 67. */
export function pitchClassToMidi(pitchClass: number, octave: number): number {
  const midi = (octave + 1) * 12 + pitchClass
  assertMidi(midi)
  return midi
}
