import type { AccidentalPreference, ScaleType, SpelledNote, Tonic } from '../../types/music'
import { TONICS } from '../../types/music'
import { normalizePitchClass } from './interval'
import { letterAt, spelledNoteToString, spellWithLetter } from './spelling'

/** Semitone offsets from the tonic for each supported scale type. */
export const SCALE_INTERVALS: Readonly<Record<ScaleType, readonly number[]>> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  'natural-minor': [0, 2, 3, 5, 7, 8, 10],
}

export const SCALE_TYPE_LABELS: Readonly<Record<ScaleType, string>> = {
  major: 'Major',
  'natural-minor': 'Natural Minor',
}

export function tonicToPitchClass(tonic: Tonic): number {
  return TONICS.indexOf(tonic)
}

/**
 * Spells a scale from an already-spelled tonic: each degree uses the next
 * letter, so every letter appears exactly once (G major → … F#, not Gb).
 */
export function buildSpelledScale(tonic: SpelledNote, scaleType: ScaleType): SpelledNote[] {
  return SCALE_INTERVALS[scaleType].map((offset, degree) =>
    spellWithLetter(normalizePitchClass(tonic.pitchClass + offset), letterAt(tonic.letter, degree)),
  )
}

/** Sum of accidentals in a scale (positive = sharp key, negative = flat key). */
export function getScaleAccidentalSum(scale: readonly SpelledNote[]): number {
  return scale.reduce((sum, note) => sum + note.accidental, 0)
}

function accidentalCount(scale: readonly SpelledNote[]): number {
  return scale.reduce((sum, note) => sum + Math.abs(note.accidental), 0)
}

/**
 * Chooses how to spell the tonic.
 * - Natural tonics are always natural.
 * - 'sharp' / 'flat' force the black-key tonic spelling (C# vs Db).
 * - 'auto' picks the spelling whose scale has fewer accidentals
 *   (Db major over C# major, C# minor over Db minor); ties prefer sharps.
 */
export function spellTonic(
  tonic: Tonic,
  scaleType: ScaleType,
  preference: AccidentalPreference,
): SpelledNote {
  const pitchClass = tonicToPitchClass(tonic)
  const sharp = spellWithLetter(pitchClass, tonic[0] as SpelledNote['letter'])
  if (sharp.accidental === 0) return sharp

  const flat = spellWithLetter(pitchClass, letterAt(sharp.letter, 1))
  if (preference === 'sharp') return sharp
  if (preference === 'flat') return flat

  const sharpCount = accidentalCount(buildSpelledScale(sharp, scaleType))
  const flatCount = accidentalCount(buildSpelledScale(flat, scaleType))
  return flatCount < sharpCount ? flat : sharp
}

export interface GetScaleOptions {
  tonic: Tonic
  type: ScaleType
  accidentalPreference?: AccidentalPreference
}

/** Spelled scale degrees for a tonic and scale type. */
export function getSpelledScale({
  tonic,
  type,
  accidentalPreference = 'auto',
}: GetScaleOptions): SpelledNote[] {
  return buildSpelledScale(spellTonic(tonic, type, accidentalPreference), type)
}

/** Scale note names, e.g. getScale({ tonic: 'G', type: 'major' }) → G A B C D E F#. */
export function getScale(options: GetScaleOptions): string[] {
  return getSpelledScale(options).map(spelledNoteToString)
}

export function getScalePitchClasses(tonic: Tonic, type: ScaleType): number[] {
  const root = tonicToPitchClass(tonic)
  return SCALE_INTERVALS[type].map((offset) => normalizePitchClass(root + offset))
}
