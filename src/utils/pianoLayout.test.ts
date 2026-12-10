import { describe, expect, it } from 'vitest'
import { buildPianoKeys, clampOctaveRange, countWhiteKeys, createOctaveRange } from './pianoLayout'

describe('pianoLayout', () => {
  it('creates C-to-C ranges', () => {
    expect(createOctaveRange(3, 3)).toEqual({ startMidi: 48, endMidi: 84 })
  })

  it('builds C3–C6 with 22 white and 15 black keys in musical order', () => {
    const keys = buildPianoKeys(createOctaveRange(3, 3))
    expect(keys).toHaveLength(37)
    expect(countWhiteKeys(keys)).toBe(22)
    expect(keys.filter((key) => key.isBlack)).toHaveLength(15)
    expect(keys[0].noteName).toBe('C3')
    expect(keys.at(-1)?.noteName).toBe('C6')
    expect(keys.map((key) => key.midi)).toEqual(Array.from({ length: 37 }, (_, i) => 48 + i))
  })

  it('assigns white indexes so black keys sit on the right boundary', () => {
    const keys = buildPianoKeys(createOctaveRange(4, 1))
    const byName = Object.fromEntries(keys.map((key) => [key.noteName, key.whiteIndex]))
    expect(byName).toMatchObject({ C4: 0, 'C#4': 1, D4: 1, 'D#4': 2, E4: 2, F4: 3, 'F#4': 4 })
  })

  it('rejects inverted ranges', () => {
    expect(() => buildPianoKeys({ startMidi: 60, endMidi: 59 })).toThrow(RangeError)
  })

  it('clamps octave ranges into C1–C8', () => {
    expect(clampOctaveRange(0, 3)).toEqual({ startOctave: 1, octaveCount: 3 })
    expect(clampOctaveRange(7, 3)).toEqual({ startOctave: 5, octaveCount: 3 })
    expect(clampOctaveRange(3, 20)).toEqual({ startOctave: 1, octaveCount: 7 })
    expect(clampOctaveRange(3, 0)).toEqual({ startOctave: 3, octaveCount: 1 })
  })
})
