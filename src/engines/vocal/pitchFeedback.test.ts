import { describe, expect, it } from 'vitest'
import type { PitchDetectionResult } from '../../types/vocal'
import { evaluateVocalPitchFeedback } from './pitchFeedback'

function makeDetection(
  frequency: number,
  midi: number,
  confidence: number = 0.95,
): PitchDetectionResult {
  return {
    frequency,
    midi,
    noteName: 'A4',
    cents: 0,
    confidence,
    detectedAt: 1000,
  }
}

describe('evaluateVocalPitchFeedback', () => {
  it('classifies in-tune, flat, and sharp relative to target MIDI', () => {
    // Target A4 = 440 Hz (MIDI 69), default tolerance ±20 cents
    expect(evaluateVocalPitchFeedback(69, makeDetection(440, 69))).toMatchObject({
      status: 'in-tune',
      centsDifference: 0,
      isUnreliable: false,
    })

    // +15 cents (≈ 443.83 Hz) -> still in-tune at ±20 cents
    expect(evaluateVocalPitchFeedback(69, makeDetection(443.83, 69))).toMatchObject({
      status: 'in-tune',
      isUnreliable: false,
    })

    // +30 cents (≈ 447.69 Hz) -> sharp
    const sharp = evaluateVocalPitchFeedback(69, makeDetection(447.69, 69))
    expect(sharp.status).toBe('sharp')
    expect(sharp.centsDifference).toBeGreaterThanOrEqual(29)
    expect(sharp.isUnreliable).toBe(false)

    // -30 cents (≈ 432.44 Hz) -> flat
    const flat = evaluateVocalPitchFeedback(69, makeDetection(432.44, 69))
    expect(flat.status).toBe('flat')
    expect(flat.centsDifference).toBeLessThanOrEqual(-29)
    expect(flat.isUnreliable).toBe(false)
  })

  it('respects configurable tolerance threshold', () => {
    // +15 cents is in-tune at ±20 cents, but sharp at ±10 cents
    expect(
      evaluateVocalPitchFeedback(69, makeDetection(443.83, 69), { toleranceCents: 10 }).status,
    ).toBe('sharp')
    expect(
      evaluateVocalPitchFeedback(69, makeDetection(443.83, 69), { toleranceCents: 20 }).status,
    ).toBe('in-tune')
  })

  it('measures multi-semitone differences accurately', () => {
    // Singing G4 (392 Hz, MIDI 67) against target A4 (MIDI 69) = -200 cents (flat)
    const result = evaluateVocalPitchFeedback(69, makeDetection(392, 67))
    expect(result.status).toBe('flat')
    expect(result.centsDifference).toBe(-200)
  })

  it('distinguishes silence (no-signal) from unreliable low-confidence detection', () => {
    const silence = evaluateVocalPitchFeedback(69, null)
    expect(silence).toMatchObject({
      status: 'no-signal',
      detectedMidi: null,
      centsDifference: null,
      isUnreliable: false,
    })

    const noisy = evaluateVocalPitchFeedback(69, makeDetection(447.69, 69, 0.5))
    expect(noisy).toMatchObject({
      status: 'no-signal',
      detectedMidi: 69,
      centsDifference: null,
      isUnreliable: true,
      confidence: 0.5,
    })
  })
})
