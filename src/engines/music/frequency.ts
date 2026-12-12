import { assertMidi } from './midi'

export const A4_MIDI = 69
export const A4_FREQUENCY = 440

/** Equal-temperament frequency in Hz (A4 = 440 Hz by default). */
export function midiToFrequency(midi: number, a4Frequency: number = A4_FREQUENCY): number {
  assertMidi(midi)
  return a4Frequency * 2 ** ((midi - A4_MIDI) / 12)
}

/** Nearest MIDI number for a frequency in Hz. */
export function frequencyToMidi(frequency: number, a4Frequency: number = A4_FREQUENCY): number {
  if (!(frequency > 0)) throw new RangeError(`Invalid frequency: ${frequency}`)
  return Math.round(A4_MIDI + 12 * Math.log2(frequency / a4Frequency))
}
