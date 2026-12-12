import { A4_FREQUENCY, A4_MIDI, frequencyToMidi, midiToFrequency } from '../music/frequency'
import { isValidMidi, midiToNoteName } from '../music/midi'
import type { PitchDetectionResult } from '../../types/vocal'

export interface PitchDetectorOptions {
  /** Minimum RMS amplitude below which input is treated as silence. */
  minRms?: number
  /** Minimum confidence (0–1) required to report a pitch. */
  minConfidence?: number
  /** Lowest vocal frequency to detect in Hz (default 65 Hz ≈ C2). */
  minFrequencyHz?: number
  /** Highest vocal frequency to detect in Hz (default 1100 Hz ≈ C#6). */
  maxFrequencyHz?: number
  /** Timestamp override for deterministic testing. */
  now?: () => number
}

export const DEFAULT_MIN_RMS = 0.015
export const DEFAULT_MIN_CONFIDENCE = 0.8
export const DEFAULT_MIN_FREQ_HZ = 65
export const DEFAULT_MAX_FREQ_HZ = 1100

/** Computes root-mean-square amplitude of a normalized [-1, 1] audio frame. */
export function computeRms(buffer: Float32Array): number {
  if (buffer.length === 0) return 0
  let sumSquares = 0
  for (let i = 0; i < buffer.length; i += 1) {
    sumSquares += buffer[i] * buffer[i]
  }
  return Math.sqrt(sumSquares / buffer.length)
}

/** Converts a frequency in Hz to nearest MIDI note, note name, and signed cents (-50..+50). */
export function frequencyToPitch(
  frequency: number,
  a4Frequency: number = A4_FREQUENCY,
): { midi: number; cents: number; noteName: string } | null {
  if (!(frequency > 0) || !Number.isFinite(frequency)) return null
  const exactMidi = A4_MIDI + 12 * Math.log2(frequency / a4Frequency)
  const midi = frequencyToMidi(frequency, a4Frequency)
  if (!isValidMidi(midi)) return null

  const targetFreq = midiToFrequency(midi, a4Frequency)
  const cents = Math.round(1200 * Math.log2(frequency / targetFreq))
  return {
    midi,
    cents: Math.max(-50, Math.min(50, Number.isFinite(cents) ? cents : Math.round((exactMidi - midi) * 100))),
    noteName: midiToNoteName(midi),
  }
}

/**
 * Pure-TypeScript monophonic pitch detector using the YIN cumulative mean
 * normalized difference function (CMNDF) with parabolic interpolation.
 * Returns `null` for silence or low-confidence/noisy frames.
 */
export function detectPitch(
  buffer: Float32Array,
  sampleRate: number,
  options: PitchDetectorOptions = {},
): PitchDetectionResult | null {
  if (buffer.length < 64 || !(sampleRate > 0)) return null

  const minRms = options.minRms ?? DEFAULT_MIN_RMS
  const minConfidence = options.minConfidence ?? DEFAULT_MIN_CONFIDENCE
  const minFreq = options.minFrequencyHz ?? DEFAULT_MIN_FREQ_HZ
  const maxFreq = options.maxFrequencyHz ?? DEFAULT_MAX_FREQ_HZ

  const rms = computeRms(buffer)
  if (rms < minRms) return null

  const halfLen = Math.floor(buffer.length / 2)
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq))
  const maxLag = Math.min(halfLen - 1, Math.ceil(sampleRate / minFreq))
  if (maxLag <= minLag) return null

  // Step 1 & 2: Difference function d(tau) and CMNDF d'(tau)
  const diff = new Float32Array(maxLag + 1)
  const cmndf = new Float32Array(maxLag + 1)
  cmndf[0] = 1

  let runningSum = 0
  for (let tau = 1; tau <= maxLag; tau += 1) {
    let sum = 0
    for (let i = 0; i < halfLen; i += 1) {
      const delta = buffer[i] - buffer[i + tau]
      sum += delta * delta
    }
    diff[tau] = sum
    runningSum += sum
    cmndf[tau] = runningSum > 0 ? (sum * tau) / runningSum : 1
  }

  // Step 3: Absolute threshold (first local minimum below threshold = 1 - minConfidence)
  const threshold = 1 - minConfidence
  let bestLag = -1
  for (let tau = minLag; tau <= maxLag; tau += 1) {
    if (cmndf[tau] < threshold) {
      while (tau + 1 <= maxLag && cmndf[tau + 1] < cmndf[tau]) {
        tau += 1
      }
      bestLag = tau
      break
    }
  }

  if (bestLag === -1) return null

  // Step 4: Parabolic interpolation around bestLag for sub-sample precision
  let refinedLag = bestLag
  if (bestLag > minLag && bestLag < maxLag) {
    const s0 = cmndf[bestLag - 1]
    const s1 = cmndf[bestLag]
    const s2 = cmndf[bestLag + 1]
    const denom = 2 * (2 * s1 - s2 - s0)
    if (Math.abs(denom) > 1e-12) {
      refinedLag = bestLag + (s2 - s0) / denom
    }
  }

  const frequency = sampleRate / refinedLag
  if (frequency < minFreq || frequency > maxFreq) return null

  const confidence = Math.max(0, Math.min(1, 1 - cmndf[bestLag]))
  if (confidence < minConfidence) return null

  const pitch = frequencyToPitch(frequency)
  if (!pitch) return null

  return {
    frequency,
    midi: pitch.midi,
    noteName: pitch.noteName,
    cents: pitch.cents,
    confidence,
    detectedAt: (options.now ?? Date.now)(),
  }
}
