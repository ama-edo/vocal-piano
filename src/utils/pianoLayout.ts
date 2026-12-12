import type { PianoKeyData, PianoRange } from '../types/piano'
import { isBlackKey, isValidMidi, midiToNoteName, octaveStartMidi } from '../engines/music/midi'

/** Lowest/highest octave boundaries the UI allows (C1 … C8, covered by samples). */
export const MIN_START_OCTAVE = 1
export const MAX_END_OCTAVE = 8
export const MAX_OCTAVE_COUNT = MAX_END_OCTAVE - MIN_START_OCTAVE

/** Builds a C-to-C range spanning `octaveCount` octaves, e.g. (3, 3) → C3–C6. */
export function createOctaveRange(startOctave: number, octaveCount: number): PianoRange {
  return {
    startMidi: octaveStartMidi(startOctave),
    endMidi: octaveStartMidi(startOctave + octaveCount),
  }
}

/** Keeps start octave and count inside the supported C1–C8 window. */
export function clampOctaveRange(
  startOctave: number,
  octaveCount: number,
): { startOctave: number; octaveCount: number } {
  const count = Math.min(Math.max(Math.round(octaveCount), 1), MAX_OCTAVE_COUNT)
  const start = Math.min(
    Math.max(Math.round(startOctave), MIN_START_OCTAVE),
    MAX_END_OCTAVE - count,
  )
  return { startOctave: start, octaveCount: count }
}

/** Lists the keys in a range in musical order with layout metadata. */
export function buildPianoKeys({ startMidi, endMidi }: PianoRange): PianoKeyData[] {
  if (!isValidMidi(startMidi) || !isValidMidi(endMidi) || startMidi > endMidi) {
    throw new RangeError(`Invalid piano range: ${startMidi}–${endMidi}`)
  }
  const keys: PianoKeyData[] = []
  let whiteCount = 0
  for (let midi = startMidi; midi <= endMidi; midi += 1) {
    const isBlack = isBlackKey(midi)
    keys.push({ midi, noteName: midiToNoteName(midi), isBlack, whiteIndex: whiteCount })
    if (!isBlack) whiteCount += 1
  }
  return keys
}

export function countWhiteKeys(keys: readonly PianoKeyData[]): number {
  return keys.reduce((count, key) => (key.isBlack ? count : count + 1), 0)
}
