import { midiToFrequency } from '../music/frequency'
import { isValidMidi } from '../music/midi'
import type { PitchDetectionResult, VocalPitchFeedback, VocalPitchStatus } from '../../types/vocal'

export const DEFAULT_PITCH_TOLERANCE_CENTS = 20
export const DEFAULT_FEEDBACK_MIN_CONFIDENCE = 0.8

export interface EvaluatePitchFeedbackOptions {
  /** Maximum absolute cents deviation considered "in-tune" (default 20 cents). */
  toleranceCents?: number
  /** Minimum detection confidence required before classifying flat/in-tune/sharp. */
  minConfidence?: number
}

/**
 * Compares a detected vocal pitch against a target MIDI pitch.
 * Explicitly distinguishes silence (`no-signal`, `isUnreliable: false`),
 * low-confidence readings (`no-signal`, `isUnreliable: true`), and true
 * pitch inaccuracy (`flat` / `in-tune` / `sharp`).
 */
export function evaluateVocalPitchFeedback(
  targetMidi: number,
  detected: PitchDetectionResult | null,
  options: EvaluatePitchFeedbackOptions = {},
): VocalPitchFeedback {
  const toleranceCents = Math.max(1, options.toleranceCents ?? DEFAULT_PITCH_TOLERANCE_CENTS)
  const minConfidence = options.minConfidence ?? DEFAULT_FEEDBACK_MIN_CONFIDENCE

  if (!isValidMidi(targetMidi) || !detected || !(detected.frequency > 0)) {
    return {
      targetMidi,
      detectedMidi: null,
      centsDifference: null,
      status: 'no-signal',
      confidence: 0,
      isUnreliable: false,
    }
  }

  if (detected.confidence < minConfidence) {
    return {
      targetMidi,
      detectedMidi: detected.midi,
      centsDifference: null,
      status: 'no-signal',
      confidence: detected.confidence,
      isUnreliable: true,
    }
  }

  const targetFreq = midiToFrequency(targetMidi)
  const centsDifference = Math.round(1200 * Math.log2(detected.frequency / targetFreq))

  let status: VocalPitchStatus
  if (Math.abs(centsDifference) <= toleranceCents) {
    status = 'in-tune'
  } else if (centsDifference < 0) {
    status = 'flat'
  } else {
    status = 'sharp'
  }

  return {
    targetMidi,
    detectedMidi: detected.midi,
    centsDifference,
    status,
    confidence: detected.confidence,
    isUnreliable: false,
  }
}
