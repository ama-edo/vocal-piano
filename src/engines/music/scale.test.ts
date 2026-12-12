import { describe, expect, it } from 'vitest'
import type { Tonic } from '../../types/music'
import { TONICS } from '../../types/music'
import { pitchClassInterval } from './interval'
import { getScale, getScalePitchClasses, getSpelledScale, SCALE_INTERVALS, spellTonic } from './scale'
import { getIntervalName, signedPitchClassDistance } from './interval'

describe('scale generation', () => {
  it('generates C Major', () => {
    expect(getScale({ tonic: 'C', type: 'major' })).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B'])
  })

  it('generates G Major', () => {
    expect(getScale({ tonic: 'G', type: 'major' })).toEqual(['G', 'A', 'B', 'C', 'D', 'E', 'F#'])
  })

  it('generates D Major', () => {
    expect(getScale({ tonic: 'D', type: 'major' })).toEqual(['D', 'E', 'F#', 'G', 'A', 'B', 'C#'])
  })

  it('generates A Natural Minor', () => {
    expect(getScale({ tonic: 'A', type: 'natural-minor' })).toEqual([
      'A', 'B', 'C', 'D', 'E', 'F', 'G',
    ])
  })

  it('generates E Natural Minor', () => {
    expect(getScale({ tonic: 'E', type: 'natural-minor' })).toEqual([
      'E', 'F#', 'G', 'A', 'B', 'C', 'D',
    ])
  })

  it('uses theoretical spelling: Db major uses flats (auto)', () => {
    expect(getScale({ tonic: 'C#', type: 'major' })).toEqual([
      'Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C',
    ])
    expect(getScale({ tonic: 'F', type: 'major' })).toEqual(['F', 'G', 'A', 'Bb', 'C', 'D', 'E'])
  })

  it('auto spelling picks the simpler enharmonic key', () => {
    const name = (tonic: Tonic, type: 'major' | 'natural-minor') =>
      getScale({ tonic, type })[0]
    expect(['C#', 'D#', 'F#', 'G#', 'A#'].map((t) => name(t as Tonic, 'major'))).toEqual([
      'Db', 'Eb', 'F#', 'Ab', 'Bb',
    ])
    expect(['C#', 'D#', 'F#', 'G#', 'A#'].map((t) => name(t as Tonic, 'natural-minor'))).toEqual([
      'C#', 'D#', 'F#', 'G#', 'Bb',
    ])
  })

  it('respects explicit sharp / flat tonic preference', () => {
    expect(getScale({ tonic: 'C#', type: 'major', accidentalPreference: 'sharp' })).toEqual([
      'C#', 'D#', 'E#', 'F#', 'G#', 'A#', 'B#',
    ])
    expect(getScale({ tonic: 'F#', type: 'major', accidentalPreference: 'flat' })).toEqual([
      'Gb', 'Ab', 'Bb', 'Cb', 'Db', 'Eb', 'F',
    ])
    // Natural tonics are unaffected by the preference.
    expect(spellTonic('G', 'major', 'flat')).toMatchObject({ letter: 'G', accidental: 0 })
  })

  it('verifies interval patterns and one-letter-per-degree for all 24 keys', () => {
    for (const tonic of TONICS) {
      for (const type of ['major', 'natural-minor'] as const) {
        const scale = getSpelledScale({ tonic, type })
        const intervals = scale.map((note) => pitchClassInterval(scale[0].pitchClass, note.pitchClass))
        expect(intervals).toEqual(SCALE_INTERVALS[type])
        expect(new Set(scale.map((note) => note.letter)).size).toBe(7)
        expect(scale.map((note) => note.pitchClass)).toEqual(getScalePitchClasses(tonic, type))
        // Auto spelling never needs double accidentals.
        expect(scale.every((note) => Math.abs(note.accidental) <= 1)).toBe(true)
      }
    }
  })
})

describe('interval helpers', () => {
  it('measures signed and named intervals', () => {
    expect(signedPitchClassDistance(0, 1)).toBe(1)
    expect(signedPitchClassDistance(0, 11)).toBe(-1)
    expect(getIntervalName(7)).toBe('Perfect 5th')
    expect(getIntervalName(12)).toBe('Perfect Octave')
    expect(getIntervalName(16)).toBe('Major 3rd + 1 octave')
  })
})
