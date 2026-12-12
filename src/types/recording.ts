/**
 * Piano MIDI recording and vocal accompaniment data models (Phase 4.10).
 * Stores musical MIDI note events only — never microphone audio.
 */

export interface PianoNoteEvent {
  id: string
  /** Canonical MIDI pitch (0–127). */
  midi: number
  /** Onset time in milliseconds from the start of the recording (>= 0). */
  startTimeMs: number
  /** Duration in milliseconds (> 0). */
  durationMs: number
  /** Note velocity in [0, 1]. */
  velocity: number
}

export interface PianoRecording {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  /** Total recording duration in milliseconds. */
  durationMs: number
  /** Immutable recorded MIDI note events, sorted by startTimeMs. */
  events: PianoNoteEvent[]
}

export type RecordingStatus = 'idle' | 'recording' | 'paused'

export interface RecordingSnapshot {
  status: RecordingStatus
  elapsedMs: number
  activeNoteCount: number
  recordedEventCount: number
}

/**
 * Strategy for choosing a monophonic target melody from a (possibly polyphonic)
 * piano recording during vocal practice. Does not perform audio source separation.
 */
export type TargetSequenceMode = 'highest' | 'lowest' | 'custom'

export type RecordingPlaybackStatus = 'stopped' | 'playing' | 'paused'

export interface RecordingPlaybackSnapshot {
  status: RecordingPlaybackStatus
  recordingId: string | null
  currentTimeMs: number
  durationMs: number
  speedMultiplier: number
  volume: number
  /** Non-destructive pitch transposition in semitones (-12..+12). */
  transposeSemitones: number
  loop: boolean
  activeEvents: readonly PianoNoteEvent[]
  /** Currently active target note (with transposed MIDI) for Vocal Practice. */
  activeTargetMidi: number | null
}
