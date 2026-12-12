import type { AccidentalPreference, NoteLetter, PitchClass, SpelledNote } from '../../types/music'
import { NOTE_LETTERS } from '../../types/music'
import { normalizePitchClass, signedPitchClassDistance } from './interval'

/** Pitch class of each natural letter. */
export const LETTER_PITCH_CLASSES: Readonly<Record<NoteLetter, PitchClass>> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
}

/** Default spellings when no key context is available. */
const SHARP_SPELLINGS: readonly [NoteLetter, number][] = [
  ['C', 0], ['C', 1], ['D', 0], ['D', 1], ['E', 0], ['F', 0],
  ['F', 1], ['G', 0], ['G', 1], ['A', 0], ['A', 1], ['B', 0],
]
const FLAT_SPELLINGS: readonly [NoteLetter, number][] = [
  ['C', 0], ['D', -1], ['D', 0], ['E', -1], ['E', 0], ['F', 0],
  ['G', -1], ['G', 0], ['A', -1], ['A', 0], ['B', -1], ['B', 0],
]

export function letterIndex(letter: NoteLetter): number {
  return NOTE_LETTERS.indexOf(letter)
}

/** Letter `steps` letters above `letter` (wrapping B → C). */
export function letterAt(letter: NoteLetter, steps: number): NoteLetter {
  return NOTE_LETTERS[(((letterIndex(letter) + steps) % 7) + 7) % 7]
}

export function createSpelledNote(letter: NoteLetter, accidental: number): SpelledNote {
  return {
    letter,
    accidental,
    pitchClass: normalizePitchClass(LETTER_PITCH_CLASSES[letter] + accidental),
  }
}

/** Spells `pitchClass` using the given letter (accidental computed). */
export function spellWithLetter(pitchClass: PitchClass, letter: NoteLetter): SpelledNote {
  return createSpelledNote(letter, signedPitchClassDistance(LETTER_PITCH_CLASSES[letter], pitchClass))
}

/** Context-free spelling: naturals stay natural, black keys use # or b. */
export function spellPitchClass(
  pitchClass: PitchClass,
  preference: Exclude<AccidentalPreference, 'auto'> = 'sharp',
): SpelledNote {
  const table = preference === 'flat' ? FLAT_SPELLINGS : SHARP_SPELLINGS
  const [letter, accidental] = table[normalizePitchClass(pitchClass)]
  return createSpelledNote(letter, accidental)
}

export function isNaturalPitchClass(pitchClass: PitchClass): boolean {
  return SHARP_SPELLINGS[normalizePitchClass(pitchClass)][1] === 0
}

/** "#", "##", "b", "bb" or "" (ASCII, used in canonical names). */
export function accidentalToString(accidental: number): string {
  if (accidental > 0) return '#'.repeat(accidental)
  if (accidental < 0) return 'b'.repeat(-accidental)
  return ''
}

/** "F#", "Bb", "C" … */
export function spelledNoteToString(note: SpelledNote): string {
  return `${note.letter}${accidentalToString(note.accidental)}`
}

/**
 * Scientific octave of a spelled MIDI pitch. The octave follows the letter,
 * so B#3 = MIDI 60 and Cb4 = MIDI 59.
 */
export function getSpelledOctave(midi: number, note: SpelledNote): number {
  return Math.floor((midi - note.accidental) / 12) - 1
}

/** "F#4", "Cb4" … */
export function formatSpelledMidi(midi: number, note: SpelledNote): string {
  return `${spelledNoteToString(note)}${getSpelledOctave(midi, note)}`
}
