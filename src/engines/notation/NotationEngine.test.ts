import { describe, expect, it } from 'vitest'
import { DEFAULT_MUSIC_KEY_CONFIG, degreeToMidi, resolveKey } from '../music/key'
import { midiToNoteName, noteNameToMidi } from '../music/midi'
import type { MusicKeyConfig } from '../../types/music'
import { parseNumberNotation, validateNumberNotation } from './NotationEngine'

const C_MAJOR: MusicKeyConfig = { ...DEFAULT_MUSIC_KEY_CONFIG }
const G_MAJOR: MusicKeyConfig = {
  ...DEFAULT_MUSIC_KEY_CONFIG,
  tonic: 'G',
  referenceDoMidi: noteNameToMidi('G4'),
}
const A_MINOR_LA: MusicKeyConfig = {
  ...DEFAULT_MUSIC_KEY_CONFIG,
  tonic: 'A',
  scaleType: 'natural-minor',
  minorSolfegeConvention: 'la-based',
  referenceDoMidi: noteNameToMidi('C4'),
}
const A_MINOR_DO: MusicKeyConfig = {
  ...DEFAULT_MUSIC_KEY_CONFIG,
  tonic: 'A',
  scaleType: 'natural-minor',
  minorSolfegeConvention: 'do-based',
  referenceDoMidi: noteNameToMidi('A4'),
}

describe('degreeToMidi (Music Theory Engine)', () => {
  it('converts major degrees 1–7 relative to reference Do', () => {
    const key = resolveKey(G_MAJOR)
    const notes = [1, 2, 3, 4, 5, 6, 7].map((deg) => midiToNoteName(degreeToMidi(deg, key)))
    expect(notes).toEqual(['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5'])
  })

  it('supports La-based and Do-based natural minor conventions', () => {
    const laKey = resolveKey(A_MINOR_LA)
    expect(midiToNoteName(degreeToMidi(6, laKey, { octaveOffset: -1 }))).toBe('A3')
    expect(midiToNoteName(degreeToMidi(1, laKey))).toBe('C4')

    const doKey = resolveKey(A_MINOR_DO)
    expect([1, 2, 3, 4, 5, 6, 7].map((d) => midiToNoteName(degreeToMidi(d, doKey)))).toEqual([
      'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5',
    ])
  })

  it('rejects out-of-range degrees and MIDI pitches', () => {
    const key = resolveKey(C_MAJOR)
    expect(() => degreeToMidi(0, key)).toThrow(RangeError)
    expect(() => degreeToMidi(8, key)).toThrow(RangeError)
    expect(() => degreeToMidi(1, key, { octaveOffset: 10 })).toThrow(RangeError)
  })
})

describe('NotationEngine (parseNumberNotation)', () => {
  it('parses a C major scale with octave dots and barlines', () => {
    const result = parseNumberNotation("1 2 3 4 | 5 6 7 1' ||", {
      keyConfig: C_MAJOR,
      timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    })

    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.warnings).toEqual([])
    expect(result.totalBeats).toBe(8)
    expect(result.measureCount).toBe(2)
    expect(result.notes.map((n) => n.midi)).toEqual([60, 62, 64, 65, 67, 69, 71, 72])
    expect(result.notes.map((n) => n.startBeat)).toEqual([0, 1, 2, 3, 4, 5, 6, 7])
  })

  it('converts degrees according to the configured tonic (G Major)', () => {
    const result = parseNumberNotation('1 3 5 7', { keyConfig: G_MAJOR })
    expect(result.valid).toBe(true)
    expect(result.notes.map((n) => midiToNoteName(n.midi!))).toEqual(['G4', 'B4', 'D5', 'F#5'])
  })

  it('respects upper and lower octave markers and partOctaveOffset', () => {
    const result = parseNumberNotation("1,, 5, 1 1' 2''", {
      keyConfig: C_MAJOR,
      partOctaveOffset: -1, // Bass / Tenor shifted down 1 octave
    })
    expect(result.valid).toBe(true)
    expect(result.notes.map((n) => midiToNoteName(n.midi!))).toEqual([
      'C1', 'G2', 'C3', 'C4', 'D5',
    ])
  })

  it('respects sharp and flat accidentals (leading or trailing)', () => {
    const result = parseNumberNotation('4# #4 7b b7', { keyConfig: C_MAJOR })
    expect(result.valid).toBe(true)
    expect(result.notes.map((n) => n.midi)).toEqual([66, 66, 70, 70])
    expect(result.notes.map((n) => n.alteration)).toEqual([1, 1, -1, -1])
  })

  it('handles rests, extension dashes, explicit durations, and bracket subdivisions', () => {
    const result = parseNumberNotation('1 - [2 3] 0 | 5:2 [6 - 7] 1/2 2*1.5 |', {
      keyConfig: C_MAJOR,
    })
    expect(result.valid).toBe(true)
    expect(result.notes.map((n) => ({ rest: n.isRest, start: n.startBeat, dur: n.durationBeats }))).toEqual([
      { rest: false, start: 0, dur: 2 }, // 1 -
      { rest: false, start: 2, dur: 0.5 }, // [2
      { rest: false, start: 2.5, dur: 0.5 }, // 3]
      { rest: true, start: 3, dur: 1 }, // 0
      { rest: false, start: 4, dur: 2 }, // 5:2
      { rest: false, start: 6, dur: 0.666667 }, // [6 -
      { rest: false, start: 6.666667, dur: 0.333333 }, // 7]
      { rest: false, start: 7, dur: 0.5 }, // 1/2
      { rest: false, start: 7.5, dur: 1.5 }, // 2*1.5
    ])
    expect(result.totalBeats).toBeCloseTo(9)
  })

  it('warns when a completed measure does not match the time signature', () => {
    const result = parseNumberNotation('1 2 3 | 4 5 6 7 |', {
      keyConfig: C_MAJOR,
      timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    })
    expect(result.valid).toBe(true)
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0].measure).toBe(1)
  })

  it('rejects invalid tokens, unmatched brackets, leading dashes, and out-of-range MIDI', () => {
    expect(validateNumberNotation('8', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('abc', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('#4#', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('- 1', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('[1 2', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('1 2]', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('[]', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation('1:0', { keyConfig: C_MAJOR }).valid).toBe(false)
    expect(validateNumberNotation("1''''''", { keyConfig: C_MAJOR }).valid).toBe(false)
  })
})
