import type {
  AccidentalPreference,
  MusicKeyConfig,
  PianoKeyMusicInfo,
  ResolvedKey,
  ScaleType,
  SolfegeConvention,
  SpelledNote,
  Tonic,
} from '../../types/music'
import { TONICS } from '../../types/music'
import { midiToFrequency } from './frequency'
import { pitchClassInterval, signedPitchClassDistance } from './interval'
import { getPitchClass, isValidMidi, pitchClassToMidi } from './midi'
import { getOctavePosition, MAX_REFERENCE_OCTAVE, MIN_REFERENCE_OCTAVE, snapReferenceDo } from './octave'
import { buildSpelledScale, getScaleAccidentalSum, SCALE_INTERVALS, spellTonic } from './scale'
import { getSolfege } from './solfege'
import {
  createSpelledNote,
  formatSpelledMidi,
  letterIndex,
  spelledNoteToString,
} from './spelling'

export const DEFAULT_MUSIC_KEY_CONFIG: MusicKeyConfig = {
  tonic: 'C',
  scaleType: 'major',
  referenceDoMidi: 60, // C4
  accidentalPreference: 'auto',
  minorSolfegeConvention: 'la-based',
}

/** Effective solfege convention: major keys always use movable Do on the tonic. */
export function getEffectiveSolfegeConvention(
  scaleType: ScaleType,
  minorConvention: MusicKeyConfig['minorSolfegeConvention'],
): SolfegeConvention {
  return scaleType === 'major' ? 'major' : minorConvention
}

type ChromaticDirection = 'raised' | 'lowered'

/** Direction for chromatic notes when the preference is 'auto'. */
function autoChromaticDirection(
  scale: readonly SpelledNote[],
  scaleType: ScaleType,
  offsetFromTonic: number,
): ChromaticDirection {
  const sum = getScaleAccidentalSum(scale)
  if (sum > 0) return 'raised'
  if (sum < 0) return 'lowered'
  // No key signature: common practice uses Di Ri Fi Si but Te (b7) in major.
  return scaleType === 'major' && offsetFromTonic === 10 ? 'lowered' : 'raised'
}

/**
 * Spells a non-scale pitch class as either a raised lower neighbour or a
 * lowered upper neighbour. Double accidentals are avoided when a simpler
 * spelling exists; 'auto' always prefers the fewest accidentals.
 */
function spellChromatic(
  pitchClass: number,
  scale: readonly SpelledNote[],
  scaleType: ScaleType,
  preference: AccidentalPreference,
): SpelledNote {
  const lowerIndex = scale.findIndex(
    (note) => pitchClassInterval(note.pitchClass, pitchClass) === 1,
  )
  const lower = scale[lowerIndex]
  const upper = scale[(lowerIndex + 1) % scale.length]
  const raised = createSpelledNote(lower.letter, lower.accidental + 1)
  const lowered = createSpelledNote(upper.letter, upper.accidental - 1)

  const offset = pitchClassInterval(scale[0].pitchClass, pitchClass)
  const direction: ChromaticDirection =
    preference === 'sharp'
      ? 'raised'
      : preference === 'flat'
        ? 'lowered'
        : autoChromaticDirection(scale, scaleType, offset)

  let chosen = direction === 'raised' ? raised : lowered
  const other = direction === 'raised' ? lowered : raised
  const simpler = Math.abs(other.accidental) < Math.abs(chosen.accidental)
  if (simpler && (preference === 'auto' || Math.abs(chosen.accidental) > 1)) {
    chosen = other
  }
  return chosen
}

/** Calculates spellings, Do and reference octave for a key configuration. */
export function resolveKey(config: MusicKeyConfig): ResolvedKey {
  const tonic = spellTonic(config.tonic, config.scaleType, config.accidentalPreference)
  const scale = buildSpelledScale(tonic, config.scaleType)

  const spellings: SpelledNote[] = []
  for (let pitchClass = 0; pitchClass < 12; pitchClass += 1) {
    spellings.push(
      scale.find((note) => note.pitchClass === pitchClass) ??
        spellChromatic(pitchClass, scale, config.scaleType, config.accidentalPreference),
    )
  }

  const solfegeConvention = getEffectiveSolfegeConvention(
    config.scaleType,
    config.minorSolfegeConvention,
  )
  // La-based minor sings the relative major tonic (3rd degree) as Do.
  const doNote = solfegeConvention === 'la-based' ? scale[2] : tonic

  return {
    config,
    tonic,
    scaleType: config.scaleType,
    scale,
    spellings,
    solfegeConvention,
    doNote,
    referenceDoMidi: snapReferenceDo(config.referenceDoMidi, doNote.pitchClass),
  }
}

/** Full musical interpretation of a MIDI pitch inside a resolved key. */
export function getPianoKeyMusicInfo(midi: number, key: ResolvedKey): PianoKeyMusicInfo {
  const pitchClass = getPitchClass(midi)
  const spelling = key.spellings[pitchClass]
  const degreeIndex = (letterIndex(spelling.letter) - letterIndex(key.tonic.letter) + 7) % 7
  const scaleNote = key.scale[degreeIndex]
  const isDiatonic = scaleNote.pitchClass === pitchClass
  const solfege = getSolfege(spelling, { doNote: key.doNote, convention: key.solfegeConvention })

  return {
    midi,
    pitchClass,
    noteName: formatSpelledMidi(midi, spelling),
    pitchName: spelledNoteToString(spelling),
    spelling,
    solfege: solfege.syllable,
    degree: degreeIndex + 1,
    numericNotation: solfege.numeric,
    alteration: isDiatonic ? 0 : signedPitchClassDistance(scaleNote.pitchClass, pitchClass),
    octavePosition: getOctavePosition(midi, key.referenceDoMidi),
    isDiatonic,
    isTonic: pitchClass === key.tonic.pitchClass,
    frequency: midiToFrequency(midi),
  }
}

/** Display name for each tonic option given scale type and preference ("Db", "C#"…). */
export function getTonicDisplayName(
  tonic: Tonic,
  scaleType: ScaleType,
  preference: AccidentalPreference,
): string {
  return spelledNoteToString(spellTonic(tonic, scaleType, preference))
}

export interface TonicOption {
  value: Tonic
  label: string
}

export function getTonicOptions(scaleType: ScaleType, preference: AccidentalPreference): TonicOption[] {
  return TONICS.map((value) => ({ value, label: getTonicDisplayName(value, scaleType, preference) }))
}

export interface ReferenceDoOption {
  midi: number
  octave: number
  /** e.g. "C4" — the Do pitch in that octave. */
  label: string
}

/** Selectable reference-Do pitches for the key's Do (one per octave). */
export function getReferenceDoOptions(
  key: ResolvedKey,
  minOctave: number = MIN_REFERENCE_OCTAVE + 1,
  maxOctave: number = MAX_REFERENCE_OCTAVE - 1,
): ReferenceDoOption[] {
  const options: ReferenceDoOption[] = []
  for (let octave = minOctave; octave <= maxOctave; octave += 1) {
    const midi = pitchClassToMidi(key.doNote.pitchClass, octave)
    options.push({ midi, octave, label: formatSpelledMidi(midi, key.doNote) })
  }
  return options
}

export interface DegreeToMidiOptions {
  /** Semitone alteration relative to the diatonic degree (-1 flat, 0 natural, +1 sharp). */
  alteration?: number
  /** Octave shift relative to the key's reference Do. */
  octaveOffset?: number
}

/**
 * Converts a movable-Do number-notation degree (1–7) into a canonical MIDI
 * pitch using the resolved key. Keeps scale interval calculations inside the
 * Music Theory Engine so NotationEngine / SongEngine never duplicate them.
 */
export function degreeToMidi(
  degree: number,
  key: ResolvedKey,
  options: DegreeToMidiOptions = {},
): number {
  if (!Number.isInteger(degree) || degree < 1 || degree > 7) {
    throw new RangeError(`Invalid scale degree: ${degree}`)
  }
  const alteration = options.alteration ?? 0
  const octaveOffset = options.octaveOffset ?? 0
  const intervals =
    key.solfegeConvention === 'do-based'
      ? SCALE_INTERVALS['natural-minor']
      : SCALE_INTERVALS.major
  const midi = key.referenceDoMidi + intervals[degree - 1] + alteration + octaveOffset * 12
  if (!isValidMidi(midi)) {
    throw new RangeError(`Resulting MIDI pitch ${midi} is out of valid 0–127 range`)
  }
  return midi
}
