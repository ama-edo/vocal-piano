import type { AccidentalPreference, MusicalNote } from '../../types/music'
import { midiToFrequency } from './frequency'
import { getPitchClass } from './midi'
import { formatSpelledMidi, getSpelledOctave, spellPitchClass } from './spelling'

/**
 * Builds a context-free note model from MIDI. Spelling never changes the
 * pitch: 61 is always pitch class 1 at the same frequency, named "C#4" or "Db4".
 */
export function createMusicalNote(
  midi: number,
  preference: Exclude<AccidentalPreference, 'auto'> = 'sharp',
): MusicalNote {
  const pitchClass = getPitchClass(midi)
  const spelling = spellPitchClass(pitchClass, preference)
  return {
    midi,
    pitchClass,
    noteName: formatSpelledMidi(midi, spelling),
    octave: getSpelledOctave(midi, spelling),
    frequency: midiToFrequency(midi),
  }
}
