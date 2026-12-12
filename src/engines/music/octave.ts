import { pitchClassToMidi } from './midi'

export const MIN_REFERENCE_OCTAVE = 1
export const MAX_REFERENCE_OCTAVE = 7

/**
 * Octave position relative to the reference Do:
 * negative = lower (dots below), 0 = normal, positive = higher (dots above).
 * The boundary is at Do, so with Do = G4 the F#4 just below is a lower Si.
 */
export function getOctavePosition(midi: number, referenceDoMidi: number): number {
  return Math.floor((midi - referenceDoMidi) / 12)
}

/** Scientific octave in which a reference Do MIDI number sits. */
export function getReferenceOctave(referenceDoMidi: number): number {
  return Math.floor(referenceDoMidi / 12) - 1
}

/**
 * Moves the reference Do onto Do's pitch class while keeping its scientific
 * octave, e.g. reference G4 + new Do "A" → A4; reference G4 + Do "C" → C4.
 */
export function snapReferenceDo(referenceDoMidi: number, doPitchClass: number): number {
  const octave = Math.min(
    Math.max(getReferenceOctave(referenceDoMidi), MIN_REFERENCE_OCTAVE),
    MAX_REFERENCE_OCTAVE,
  )
  return pitchClassToMidi(doPitchClass, octave)
}
