import { describe, expect, it } from 'vitest'
import {
  checkChordAnswer,
  checkIntervalAnswer,
  CHORD_DEFINITIONS,
  generateChordQuestion,
  generateIntervalQuestion,
  INTERVAL_DEFINITIONS,
} from './EarTrainingEngine'

describe('EarTrainingEngine', () => {
  it('defines all 13 intervals from Unison (0) to Octave (12)', () => {
    expect(INTERVAL_DEFINITIONS).toHaveLength(13)
    expect(INTERVAL_DEFINITIONS[0]).toMatchObject({ semitones: 0, name: 'Unison' })
    expect(INTERVAL_DEFINITIONS[7]).toMatchObject({ semitones: 7, name: 'Perfect 5th' })
    expect(INTERVAL_DEFINITIONS[12]).toMatchObject({ semitones: 12, name: 'Octave' })
  })

  it('generates ascending and descending interval questions accurately', () => {
    // Pick Perfect 5th (index 7/13 ≈ 0.54) and root C4 (index 0)
    const seqAsc = [7 / 13 + 0.01, 0]
    let i = 0
    const asc = generateIntervalQuestion({ directionMode: 'ascending', rng: () => seqAsc[i++] })
    expect(asc).toMatchObject({
      rootMidi: 60,
      targetMidi: 67,
      semitones: 7,
      direction: 'ascending',
      intervalName: 'Perfect 5th',
    })
    expect(checkIntervalAnswer(asc, 7)).toBe(true)
    expect(checkIntervalAnswer(asc, 5)).toBe(false)

    // Descending Perfect 4th (index 5/13) from C4 (60) -> G3 (55)
    const seqDesc = [5 / 13 + 0.01, 0]
    let j = 0
    const desc = generateIntervalQuestion({ directionMode: 'descending', rng: () => seqDesc[j++] })
    expect(desc).toMatchObject({
      rootMidi: 60,
      targetMidi: 55,
      semitones: 5,
      direction: 'descending',
      intervalName: 'Perfect 4th',
    })
  })

  it('generates Major, Minor, Diminished, and Augmented triads accurately', () => {
    expect(CHORD_DEFINITIONS.map((c) => c.quality)).toEqual([
      'major',
      'minor',
      'diminished',
      'augmented',
    ])

    const expectedIntervals: Record<string, readonly number[]> = {
      major: [0, 4, 7],
      minor: [0, 3, 7],
      diminished: [0, 3, 6],
      augmented: [0, 4, 8],
    }

    CHORD_DEFINITIONS.forEach((def, idx) => {
      const seq = [idx / 4 + 0.01, 0] // rootMidi = minRootMidi (55)
      let k = 0
      const q = generateChordQuestion({ minRootMidi: 60, maxRootMidi: 60, rng: () => seq[k++] })
      expect(q.quality).toBe(def.quality)
      expect(q.midis.map((m) => m - 60)).toEqual(expectedIntervals[def.quality])
      expect(checkChordAnswer(q, def.quality)).toBe(true)
    })
  })
})
