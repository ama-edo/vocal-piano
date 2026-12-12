import { DEFAULT_VELOCITY } from '../audio/AudioEngine'
import { DEFAULT_MUSIC_KEY_CONFIG } from '../music/key'
import { isValidMidi } from '../music/midi'
import { sanitizeMusicKeyConfig } from '../../services/settingsStorage'
import type {
  CreateSongInput,
  ScheduledMusicalEvent,
  Song,
  SongNote,
  TimeSignature,
  VoicePart,
  VoicePartName,
} from '../../types/song'
import {
  DEFAULT_TEMPO_BPM,
  DEFAULT_TIME_SIGNATURE,
  MAX_TEMPO_BPM,
  MIN_TEMPO_BPM,
  SUPPORTED_BEAT_UNITS,
  VOICE_PART_NAMES,
  VOICE_PART_RANGES,
} from '../../types/song'

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function clamp01(value: number, fallback: number = 0.8): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback
  return Math.min(Math.max(value, 0), 1)
}

export function clampTempoBpm(bpm: number): number {
  if (typeof bpm !== 'number' || Number.isNaN(bpm)) return DEFAULT_TEMPO_BPM
  return Math.min(Math.max(Math.round(bpm), MIN_TEMPO_BPM), MAX_TEMPO_BPM)
}

export function isValidTimeSignature(ts: TimeSignature): boolean {
  return (
    Number.isInteger(ts.beatsPerMeasure) &&
    ts.beatsPerMeasure >= 1 &&
    ts.beatsPerMeasure <= 16 &&
    SUPPORTED_BEAT_UNITS.includes(ts.beatUnit)
  )
}

/** Converts musical beats to seconds at the given BPM. */
export function beatsToSeconds(beats: number, tempoBpm: number): number {
  const safeBpm = clampTempoBpm(tempoBpm)
  return (beats * 60) / safeBpm
}

/** Converts seconds to musical beats at the given BPM. */
export function secondsToBeats(seconds: number, tempoBpm: number): number {
  const safeBpm = clampTempoBpm(tempoBpm)
  return (seconds * safeBpm) / 60
}

/** Creates an independent voice part with default range/octave settings. */
export function createVoicePart(
  name: VoicePartName,
  overrides: Partial<Omit<VoicePart, 'name'>> = {},
): VoicePart {
  return {
    id: overrides.id ?? generateId(`part-${name}`),
    name,
    ...(overrides.label ? { label: overrides.label } : {}),
    notation: overrides.notation ?? '',
    notes: overrides.notes ? [...overrides.notes] : [],
    enabled: overrides.enabled ?? true,
    volume: clamp01(overrides.volume ?? 0.8),
    octaveOffset: overrides.octaveOffset ?? VOICE_PART_RANGES[name].defaultOctaveOffset,
  }
}

/** Creates the standard 4-part SATB choir tracks. */
export function createDefaultSATBParts(): VoicePart[] {
  return VOICE_PART_NAMES.map((name) => createVoicePart(name))
}

/** Creates a validated Song document with SATB tracks and Phase 2 MusicKeyConfig. */
export function createSong(input: CreateSongInput): Song {
  const now = new Date().toISOString()
  const title = input.title.trim() || 'Untitled Song'
  const keyConfig = sanitizeMusicKeyConfig({
    ...DEFAULT_MUSIC_KEY_CONFIG,
    ...input.keyConfig,
  })
  const timeSignature =
    input.timeSignature && isValidTimeSignature(input.timeSignature)
      ? { ...input.timeSignature }
      : { ...DEFAULT_TIME_SIGNATURE }

  const song: Song = {
    id: generateId('song'),
    title,
    keyConfig,
    tempoBpm: clampTempoBpm(input.tempoBpm ?? DEFAULT_TEMPO_BPM),
    timeSignature,
    parts: input.parts && input.parts.length > 0 ? [...input.parts] : createDefaultSATBParts(),
    createdAt: now,
    updatedAt: now,
  }

  const composer = input.composer?.trim()
  if (composer) song.composer = composer
  const description = input.description?.trim()
  if (description) song.description = description

  return song
}

/** Total duration of a single voice part in musical beats. */
export function getPartDurationBeats(part: Pick<VoicePart, 'notes'>): number {
  let maxEnd = 0
  for (const note of part.notes) {
    const end = note.startBeat + note.durationBeats
    if (end > maxEnd) maxEnd = end
  }
  return maxEnd
}

/** Total duration of a song across all voice parts in musical beats. */
export function getSongDurationBeats(song: Pick<Song, 'parts'>): number {
  let maxEnd = 0
  for (const part of song.parts) {
    const partEnd = getPartDurationBeats(part)
    if (partEnd > maxEnd) maxEnd = partEnd
  }
  return maxEnd
}

export function getSongDurationSeconds(
  song: Pick<Song, 'parts' | 'tempoBpm'>,
  tempoOverrideBpm?: number,
): number {
  return beatsToSeconds(getSongDurationBeats(song), tempoOverrideBpm ?? song.tempoBpm)
}

/** Number of measures occupied by the song (at least 0 when empty). */
export function getMeasureCount(song: Pick<Song, 'parts' | 'timeSignature'>): number {
  const totalBeats = getSongDurationBeats(song)
  if (totalBeats <= 0) return 0
  return Math.ceil(totalBeats / song.timeSignature.beatsPerMeasure)
}

/**
 * Resolves which voice parts are active for playback:
 * - If `soloPartId` is set and matches a part, returns only that part.
 * - Otherwise returns every part where `enabled === true`.
 */
export function getActiveVoiceParts(
  song: Pick<Song, 'parts'>,
  soloPartId?: string | null,
): VoicePart[] {
  if (soloPartId) {
    const solo = song.parts.find((part) => part.id === soloPartId)
    if (solo) return [solo]
  }
  return song.parts.filter((part) => part.enabled)
}

export interface BuildTimelineOptions {
  /** When provided, only this voice part is scheduled (solo practice mode). */
  soloPartId?: string | null
  /** Optional tempo override in BPM (e.g. slow practice speed). */
  tempoBpm?: number
}

function isPlayableNote(note: SongNote): note is SongNote & { midi: number } {
  return (
    !note.isRest &&
    typeof note.midi === 'number' &&
    isValidMidi(note.midi) &&
    note.startBeat >= 0 &&
    note.durationBeats > 0
  )
}

/**
 * Flattens active voice parts into time-ordered `ScheduledMusicalEvent[]` for
 * the PlaybackEngine. Preserves individual note timing, duration, polyphony,
 * and scales velocity by each part's volume.
 */
export function buildTimelineEvents(
  song: Pick<Song, 'parts' | 'tempoBpm'>,
  options: BuildTimelineOptions = {},
): ScheduledMusicalEvent[] {
  const activeParts = getActiveVoiceParts(song, options.soloPartId)
  const tempoBpm = clampTempoBpm(options.tempoBpm ?? song.tempoBpm)
  const events: ScheduledMusicalEvent[] = []

  for (const part of activeParts) {
    const partGain = clamp01(part.volume)
    for (const note of part.notes) {
      if (!isPlayableNote(note)) continue
      const noteVelocity = clamp01(note.velocity ?? DEFAULT_VELOCITY, DEFAULT_VELOCITY)
      events.push({
        id: `${part.id}:${note.id}`,
        partId: part.id,
        partName: part.name,
        midi: note.midi,
        startBeat: note.startBeat,
        durationBeats: note.durationBeats,
        startSeconds: beatsToSeconds(note.startBeat, tempoBpm),
        durationSeconds: beatsToSeconds(note.durationBeats, tempoBpm),
        velocity: clamp01(noteVelocity * partGain),
      })
    }
  }

  events.sort(
    (a, b) =>
      a.startBeat - b.startBeat ||
      a.partName.localeCompare(b.partName) ||
      a.midi - b.midi,
  )
  return events
}
