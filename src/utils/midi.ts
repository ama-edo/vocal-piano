/**
 * Minimal MIDI helpers required by the Phase 1 piano engine.
 *
 * MIDI note numbers are the primary pitch representation (C4 = 60, A4 = 69).
 * Full music-theory features (spelling preferences, scales, solfege) belong to
 * the Phase 2 music engine and are intentionally not implemented here.
 */

export const NOTE_NAMES_SHARP = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const

export const MIDI_MIN = 0
export const MIDI_MAX = 127
export const A4_MIDI = 69
export const A4_FREQUENCY = 440

const BLACK_KEY_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])
const NATURAL_OFFSETS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}
const NOTE_NAME_PATTERN = /^([A-Ga-g])([#b]?)(-?\d+)$/

export function isValidMidi(midi: number): boolean {
  return Number.isInteger(midi) && midi >= MIDI_MIN && midi <= MIDI_MAX
}

function assertMidi(midi: number): void {
  if (!isValidMidi(midi)) {
    throw new RangeError(`Invalid MIDI note number: ${midi}`)
  }
}

/** Pitch class 0–11 (C = 0). */
export function getPitchClass(midi: number): number {
  assertMidi(midi)
  return midi % 12
}

/** Scientific pitch notation octave (C4 = middle C = MIDI 60). */
export function getOctave(midi: number): number {
  assertMidi(midi)
  return Math.floor(midi / 12) - 1
}

/** Converts a MIDI number to a sharp-spelled note name, e.g. 61 → "C#4". */
export function midiToNoteName(midi: number): string {
  return `${NOTE_NAMES_SHARP[getPitchClass(midi)]}${getOctave(midi)}`
}

/** Parses note names such as "C4", "F#3" or "Bb2" into MIDI numbers. */
export function noteNameToMidi(noteName: string): number {
  const match = NOTE_NAME_PATTERN.exec(noteName.trim())
  if (!match) {
    throw new Error(`Invalid note name: "${noteName}"`)
  }
  const [, letter, accidental, octaveText] = match
  const accidentalOffset = accidental === '#' ? 1 : accidental === 'b' ? -1 : 0
  const midi =
    (Number(octaveText) + 1) * 12 + NATURAL_OFFSETS[letter.toUpperCase()] + accidentalOffset
  assertMidi(midi)
  return midi
}

export function isBlackKey(midi: number): boolean {
  return BLACK_KEY_PITCH_CLASSES.has(getPitchClass(midi))
}

/** Equal-temperament frequency in Hz (A4 = 440 Hz). */
export function midiToFrequency(midi: number): number {
  assertMidi(midi)
  return A4_FREQUENCY * 2 ** ((midi - A4_MIDI) / 12)
}

/** MIDI number of the C that starts the given octave, e.g. 4 → 60. */
export function octaveStartMidi(octave: number): number {
  const midi = (octave + 1) * 12
  assertMidi(midi)
  return midi
}
