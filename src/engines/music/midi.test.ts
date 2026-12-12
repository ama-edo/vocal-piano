import { describe, expect, it } from 'vitest'
import { frequencyToMidi, midiToFrequency } from './frequency'
import {
  getOctave,
  getPitchClass,
  isBlackKey,
  midiToNoteName,
  noteNameToMidi,
  octaveStartMidi,
  pitchClassToMidi,
} from './midi'
import { createMusicalNote } from './note'

describe('MIDI and note conversion', () => {
  it('converts MIDI numbers to note names (reference table)', () => {
    expect(midiToNoteName(60)).toBe('C4')
    expect(midiToNoteName(61)).toBe('C#4')
    expect(midiToNoteName(62)).toBe('D4')
    expect(midiToNoteName(69)).toBe('A4')
    expect(midiToNoteName(71)).toBe('B4')
    expect(midiToNoteName(72)).toBe('C5')
    expect(midiToNoteName(21)).toBe('A0')
    expect(midiToNoteName(108)).toBe('C8')
  })

  it('supports sharp and flat notation without changing pitch', () => {
    expect(midiToNoteName(61, 'flat')).toBe('Db4')
    expect(midiToNoteName(70, 'flat')).toBe('Bb4')
    expect(midiToNoteName(70, 'sharp')).toBe('A#4')
    expect(noteNameToMidi('Db4')).toBe(noteNameToMidi('C#4'))
  })

  it('converts pitch classes correctly for all 12 chromatic notes', () => {
    for (let pc = 0; pc < 12; pc += 1) {
      expect(getPitchClass(60 + pc)).toBe(pc)
      expect(getPitchClass(36 + pc)).toBe(pc)
    }
  })

  it('identifies octaves (same pitch class, different pitches)', () => {
    expect(noteNameToMidi('G3')).toBe(55)
    expect(noteNameToMidi('G4')).toBe(67)
    expect(noteNameToMidi('G5')).toBe(79)
    expect(getOctave(55)).toBe(3)
    expect(getOctave(59)).toBe(3)
    expect(getOctave(60)).toBe(4)
  })

  it('parses sharps, flats and double accidentals', () => {
    expect(noteNameToMidi('F#3')).toBe(54)
    expect(noteNameToMidi('Gb3')).toBe(54)
    expect(noteNameToMidi('Cb4')).toBe(59)
    expect(noteNameToMidi('B#3')).toBe(60)
    expect(noteNameToMidi('F##4')).toBe(67)
    expect(noteNameToMidi('Bbb4')).toBe(69)
  })

  it('round-trips every MIDI note in both spellings', () => {
    for (let midi = 0; midi <= 127; midi += 1) {
      expect(noteNameToMidi(midiToNoteName(midi))).toBe(midi)
      expect(noteNameToMidi(midiToNoteName(midi, 'flat'))).toBe(midi)
    }
  })

  it('rejects invalid input', () => {
    expect(() => noteNameToMidi('H4')).toThrow()
    expect(() => midiToNoteName(128)).toThrow(RangeError)
    expect(() => midiToNoteName(1.5)).toThrow(RangeError)
  })

  it('identifies black keys', () => {
    const blacks = [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71].filter(isBlackKey)
    expect(blacks.map((midi) => midiToNoteName(midi))).toEqual(['C#4', 'D#4', 'F#4', 'G#4', 'A#4'])
  })

  it('builds MIDI from octave and pitch class', () => {
    expect(octaveStartMidi(4)).toBe(60)
    expect(pitchClassToMidi(7, 4)).toBe(67)
  })
})

describe('frequency', () => {
  it('calculates equal-tempered frequencies', () => {
    expect(midiToFrequency(69)).toBe(440)
    expect(midiToFrequency(81)).toBeCloseTo(880)
    expect(midiToFrequency(57)).toBeCloseTo(220)
    expect(midiToFrequency(60)).toBeCloseTo(261.626, 3)
  })

  it('converts frequencies back to the nearest MIDI number', () => {
    expect(frequencyToMidi(440)).toBe(69)
    expect(frequencyToMidi(261.63)).toBe(60)
    expect(() => frequencyToMidi(0)).toThrow(RangeError)
  })
})

describe('createMusicalNote', () => {
  it('generates note information from MIDI', () => {
    expect(createMusicalNote(61)).toEqual({
      midi: 61,
      pitchClass: 1,
      noteName: 'C#4',
      octave: 4,
      frequency: midiToFrequency(61),
    })
  })

  it('spelling preference changes the name only', () => {
    const sharp = createMusicalNote(70, 'sharp')
    const flat = createMusicalNote(70, 'flat')
    expect(flat.noteName).toBe('Bb4')
    expect(flat.pitchClass).toBe(sharp.pitchClass)
    expect(flat.frequency).toBe(sharp.frequency)
  })
})
