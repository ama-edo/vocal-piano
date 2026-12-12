import type { MusicKeyConfig } from './music'

/** Standard four-part choir voices (Phase 4 §3). */
export const VOICE_PART_NAMES = ['soprano', 'alto', 'tenor', 'bass'] as const
export type VoicePartName = (typeof VOICE_PART_NAMES)[number]

export const VOICE_PART_LABELS: Readonly<Record<VoicePartName, string>> = {
  soprano: 'Soprano',
  alto: 'Alto',
  tenor: 'Tenor',
  bass: 'Bass',
}

export interface VoiceRangeSpec {
  minMidi: number
  maxMidi: number
  /** Default octave shift relative to the song's reference Do. */
  defaultOctaveOffset: number
}

/** Typical vocal ranges for SATB choir parts. */
export const VOICE_PART_RANGES: Readonly<Record<VoicePartName, VoiceRangeSpec>> = {
  soprano: { minMidi: 60, maxMidi: 81, defaultOctaveOffset: 0 }, // C4–A5
  alto: { minMidi: 53, maxMidi: 74, defaultOctaveOffset: 0 }, // F3–D5
  tenor: { minMidi: 48, maxMidi: 69, defaultOctaveOffset: -1 }, // C3–A4
  bass: { minMidi: 40, maxMidi: 64, defaultOctaveOffset: -1 }, // E2–E4
}

export const SUPPORTED_BEAT_UNITS = [2, 4, 8] as const
export type BeatUnit = (typeof SUPPORTED_BEAT_UNITS)[number]

export interface TimeSignature {
  beatsPerMeasure: number
  beatUnit: BeatUnit
}

export const DEFAULT_TIME_SIGNATURE: TimeSignature = {
  beatsPerMeasure: 4,
  beatUnit: 4,
}

export const MIN_TEMPO_BPM = 30
export const MAX_TEMPO_BPM = 240
export const DEFAULT_TEMPO_BPM = 100

/**
 * A single note or rest event inside a voice part.
 * Timing is stored in musical beats so changing tempo never mutates song data.
 */
export interface SongNote {
  id: string
  /** Beat offset from the start of the song (>= 0). */
  startBeat: number
  /** Duration in musical beats (> 0). */
  durationBeats: number
  isRest: boolean
  /** Canonical MIDI pitch (0–127) when `isRest` is false. */
  midi?: number
  /** Optional movable-Do scale degree (1–7) from number notation. */
  degree?: number
  /** Optional chromatic alteration (-1 flat, 0 natural, +1 sharp). */
  alteration?: number
  /** Optional octave offset relative to reference Do. */
  octaveOffset?: number
  /** Playback velocity (0–1). */
  velocity?: number
  /** Optional vocal syllable/lyric. */
  lyric?: string
}

/** Independent choir voice track inside a song. */
export interface VoicePart {
  id: string
  name: VoicePartName
  label?: string
  /** Raw number-notation text (parsed by NotationEngine in Milestone 4.2). */
  notation: string
  notes: SongNote[]
  enabled: boolean
  /** Track gain multiplier (0–1). */
  volume: number
  /** Per-part octave offset relative to the song's reference Do. */
  octaveOffset: number
}

/** Complete local-first song document supporting SATB choir practice. */
export interface Song {
  id: string
  title: string
  composer?: string
  description?: string
  keyConfig: MusicKeyConfig
  tempoBpm: number
  timeSignature: TimeSignature
  parts: VoicePart[]
  createdAt: string
  updatedAt: string
}

/**
 * Flattened, time-sorted event ready for the audio PlaybackEngine (Milestone 4.4).
 * Completely independent of React render cycles.
 */
export interface ScheduledMusicalEvent {
  id: string
  partId: string
  partName: VoicePartName
  midi: number
  startBeat: number
  durationBeats: number
  startSeconds: number
  durationSeconds: number
  velocity: number
}

export interface CreateSongInput {
  title: string
  composer?: string
  description?: string
  keyConfig?: Partial<MusicKeyConfig>
  tempoBpm?: number
  timeSignature?: TimeSignature
  parts?: VoicePart[]
}

export interface UpdateSongMetadataInput {
  title?: string
  composer?: string
  description?: string
  keyConfig?: MusicKeyConfig
  tempoBpm?: number
  timeSignature?: TimeSignature
}
