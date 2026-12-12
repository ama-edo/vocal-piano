export type MicrophoneStatus =
  | 'idle'
  | 'requesting'
  | 'listening'
  | 'denied'
  | 'unsupported'
  | 'error'

/** Monophonic fundamental pitch detection result (Phase 4 §7). */
export interface PitchDetectionResult {
  frequency: number
  midi: number
  noteName: string
  /** Signed cents offset (-50..+50) from the nearest equal-tempered semitone. */
  cents: number
  /** Detection confidence in [0, 1]. */
  confidence: number
  /** Timestamp in ms (Date.now()). */
  detectedAt: number
}

export interface VocalPitchSnapshot {
  status: MicrophoneStatus
  error: string | null
  result: PitchDetectionResult | null
  /** Root-mean-square signal amplitude in [0, 1]. */
  rms: number
}

export type VocalPitchStatus = 'flat' | 'in-tune' | 'sharp' | 'no-signal'

/** Comparison between detected vocal pitch and expected target pitch (Phase 4 §8). */
export interface VocalPitchFeedback {
  targetMidi: number
  detectedMidi: number | null
  /** Signed cents difference relative to targetMidi (negative = flat, positive = sharp). */
  centsDifference: number | null
  status: VocalPitchStatus
  confidence: number
  /** True when a reading was present but rejected for low confidence. */
  isUnreliable: boolean
}
