import type { SolfegeConvention, SpelledNote } from '../../types/music'
import { signedPitchClassDistance } from './interval'
import { SCALE_INTERVALS } from './scale'
import { accidentalToString, letterIndex } from './spelling'

/** Syllables per Do-relative degree (0 = Do … 6 = 7th), keyed by alteration. */
type SyllableRow = Partial<Record<-1 | 0 | 1, string>>

const SYLLABLES: readonly SyllableRow[] = [
  { 0: 'Do', 1: 'Di' },
  { [-1]: 'Ra', 0: 'Re', 1: 'Ri' },
  { [-1]: 'Me', 0: 'Mi' },
  { 0: 'Fa', 1: 'Fi' },
  { [-1]: 'Se', 0: 'Sol', 1: 'Si' },
  { [-1]: 'Le', 0: 'La', 1: 'Li' },
  { [-1]: 'Te' }, // natural 7th depends on the convention, see seventhSyllable()
]

/**
 * Natural 7th syllable: "Si" in the major (Latin/Indonesian) convention,
 * "Ti" in the minor conventions — where "Si" means raised Sol (e.g. G# in A minor).
 */
export function seventhSyllable(convention: SolfegeConvention): string {
  return convention === 'major' ? 'Si' : 'Ti'
}

export interface SolfegeContext {
  /** The note sung as Do. */
  doNote: SpelledNote
  convention: SolfegeConvention
}

export interface SolfegeResult {
  syllable: string
  /** 1–7: movable-Do numeric notation (1 = Do). */
  numeric: number
  /** Alteration relative to the major-scale degree measured from Do. */
  alterationFromDo: number
}

/**
 * Movable-Do solfege for a spelled note. The degree comes from the letter
 * distance to Do and the alteration from the pitch difference to that
 * degree in a major scale on Do — so Eb in C minor (do-based) is "Me" and
 * G# in A minor (la-based, Do = C) is "Si".
 */
export function getSolfege(note: SpelledNote, { doNote, convention }: SolfegeContext): SolfegeResult {
  const degree = (letterIndex(note.letter) - letterIndex(doNote.letter) + 7) % 7
  const referencePitchClass = (doNote.pitchClass + SCALE_INTERVALS.major[degree]) % 12
  const alteration = signedPitchClassDistance(referencePitchClass, note.pitchClass)

  const row = SYLLABLES[degree]
  let syllable = alteration === 0 && degree === 6 ? seventhSyllable(convention) : undefined
  syllable ??= row[alteration as -1 | 0 | 1]
  if (!syllable) {
    // Rare spellings (raised Mi, lowered Fa, double accidentals): base + accidental.
    const base = degree === 6 ? seventhSyllable(convention) : (row[0] as string)
    syllable = `${base}${accidentalToString(alteration)}`
  }
  return { syllable, numeric: degree + 1, alterationFromDo: alteration }
}

/** Syllables of the seven diatonic degrees, useful for UI legends and tests. */
export function getScaleSolfege(
  scale: readonly SpelledNote[],
  context: SolfegeContext,
): string[] {
  return scale.map((note) => getSolfege(note, context).syllable)
}

export const SOLFEGE_CONVENTION_LABELS: Readonly<Record<SolfegeConvention, string>> = {
  major: 'Major (Do = tonic)',
  'la-based': 'La-based minor',
  'do-based': 'Do-based minor',
}
