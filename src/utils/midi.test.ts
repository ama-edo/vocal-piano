import { describe, expect, it } from 'vitest'
import {
  getOctave,
  isBlackKey,
  midiToFrequency,
  midiToNoteName,
  noteNameToMidi,
  octaveStartMidi,
} from './midi'

describe('midi utils', () => {
  it('converts MIDI numbers to sharp note names with octave', () => {
    expect(midiToNoteName(60)).toBe('C4')
    expect(midiToNoteName(61)).toBe('C#4')
    expect(midiToNoteName(69)).toBe('A4')
    expect(midiToNoteName(21)).toBe('A0')
    expect(midiToNoteName(108)).toBe('C8')
  })

  it('distinguishes the same pitch class in different octaves', () => {
    expect(noteNameToMidi('G3')).toBe(55)
    expect(noteNameToMidi('G4')).toBe(67)
    expect(noteNameToMidi('G5')).toBe(79)
    expect(getOctave(55)).toBe(3)
  })

  it('parses sharps and flats', () => {
    expect(noteNameToMidi('F#3')).toBe(54)
    expect(noteNameToMidi('Gb3')).toBe(54)
    expect(noteNameToMidi('Cb4')).toBe(59)
  })

  it('round-trips every MIDI note', () => {
    for (let midi = 0; midi <= 127; midi += 1) {
      expect(noteNameToMidi(midiToNoteName(midi))).toBe(midi)
    }
  })

  it('rejects invalid input', () => {
    expect(() => noteNameToMidi('H4')).toThrow()
    expect(() => midiToNoteName(128)).toThrow(RangeError)
    expect(() => midiToNoteName(1.5)).toThrow(RangeError)
  })

  it('identifies black keys', () => {
    const blacks = [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71].filter(isBlackKey)
    expect(blacks.map(midiToNoteName)).toEqual(['C#4', 'D#4', 'F#4', 'G#4', 'A#4'])
  })

  it('maps notes to equal-tempered frequencies', () => {
    expect(midiToFrequency(69)).toBe(440)
    expect(midiToFrequency(81)).toBeCloseTo(880)
    expect(midiToFrequency(60)).toBeCloseTo(261.626, 3)
  })

  it('returns the C at the start of an octave', () => {
    expect(octaveStartMidi(4)).toBe(60)
    expect(octaveStartMidi(3)).toBe(48)
  })
})
