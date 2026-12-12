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
