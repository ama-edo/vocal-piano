import { getOctave, getPitchClass } from '../music/midi'

const SAMPLER_NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const

/**
 * Converts MIDI to the note-name format expected by Tone.js ("C#4").
 * Deliberately independent of the music engine's key-aware spelling: the
 * same physical key always produces the same audio note regardless of the
 * selected tonic or accidental preference.
 */
export function midiToAudioNote(midi: number): string {
  return `${SAMPLER_NOTE_NAMES[getPitchClass(midi)]}${getOctave(midi)}`
}
