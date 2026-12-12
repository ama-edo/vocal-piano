import { describe, expect, it } from 'vitest'
import { computeRms, detectPitch, frequencyToPitch } from './pitchDetector'

const SAMPLE_RATE = 44100

function sineWave(frequency: number, length: number = 2048, amplitude: number = 0.5): Float32Array {
  const buffer = new Float32Array(length)
  for (let i = 0; i < length; i += 1) {
    buffer[i] = amplitude * Math.sin((2 * Math.PI * frequency * i) / SAMPLE_RATE)
  }
  return buffer
}

describe('pitchDetector (YIN)', () => {
  it('detects A4 (440 Hz), C4 (261.63 Hz), G3 (196 Hz), and E5 (659.25 Hz)', () => {
    const cases: [number, number, string][] = [
      [440, 69, 'A4'],
      [261.6256, 60, 'C4'],
      [196.0, 55, 'G3'],
      [659.255, 76, 'E5'],
    ]

    for (const [freq, expectedMidi, expectedName] of cases) {
      const result = detectPitch(sineWave(freq), SAMPLE_RATE, { now: () => 1000 })
      expect(result).not.toBeNull()
      expect(result!.midi).toBe(expectedMidi)
      expect(result!.noteName).toBe(expectedName)
      expect(Math.abs(result!.frequency - freq)).toBeLessThan(2)
      expect(Math.abs(result!.cents)).toBeLessThanOrEqual(5)
      expect(result!.confidence).toBeGreaterThan(0.95)
      expect(result!.detectedAt).toBe(1000)
    }
  })

  it('measures sharp and flat cent deviations accurately', () => {
    // A4 + 25 cents = 440 * 2^(25/1200) ≈ 446.40 Hz
    const sharp = detectPitch(sineWave(446.4), SAMPLE_RATE)
    expect(sharp).not.toBeNull()
    expect(sharp!.midi).toBe(69)
    expect(sharp!.cents).toBeGreaterThanOrEqual(20)
    expect(sharp!.cents).toBeLessThanOrEqual(30)

    // A4 - 25 cents ≈ 433.69 Hz
    const flat = detectPitch(sineWave(433.69), SAMPLE_RATE)
    expect(flat).not.toBeNull()
    expect(flat!.midi).toBe(69)
    expect(flat!.cents).toBeLessThanOrEqual(-20)
    expect(flat!.cents).toBeGreaterThanOrEqual(-30)
  })

  it('returns null for silence and low-amplitude frames', () => {
    const silence = new Float32Array(2048)
    expect(computeRms(silence)).toBe(0)
    expect(detectPitch(silence, SAMPLE_RATE)).toBeNull()
    expect(detectPitch(sineWave(440, 2048, 0.002), SAMPLE_RATE)).toBeNull()
  })

  it('returns null for deterministic broadband noise (low confidence)', () => {
    const noise = new Float32Array(2048)
    let seed = 123456789
    for (let i = 0; i < noise.length; i += 1) {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      noise[i] = (seed / 4294967296) * 2 - 1
    }
    expect(detectPitch(noise, SAMPLE_RATE)).toBeNull()
  })

  it('frequencyToPitch converts valid frequencies and rejects non-positive inputs', () => {
    expect(frequencyToPitch(440)).toEqual({ midi: 69, cents: 0, noteName: 'A4' })
    expect(frequencyToPitch(0)).toBeNull()
    expect(frequencyToPitch(-100)).toBeNull()
  })
})
