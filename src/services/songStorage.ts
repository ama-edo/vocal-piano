import { isValidMidi } from '../engines/music/midi'
import {
  clamp01,
  clampTempoBpm,
  createDefaultSATBParts,
  isValidTimeSignature,
} from '../engines/song/SongEngine'
import type {
  BeatUnit,
  Song,
  SongNote,
  TimeSignature,
  VoicePart,
  VoicePartName,
} from '../types/song'
import {
  DEFAULT_TEMPO_BPM,
  DEFAULT_TIME_SIGNATURE,
  VOICE_PART_NAMES,
  VOICE_PART_RANGES,
} from '../types/song'
import {
  readVersionedStorage,
  sanitizeMusicKeyConfig,
  STORAGE_KEYS,
  writeVersionedStorage,
} from './settingsStorage'

export const SONG_STORAGE_VERSION = 1

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isIsoDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function isVoicePartName(value: unknown): value is VoicePartName {
  return typeof value === 'string' && VOICE_PART_NAMES.includes(value as VoicePartName)
}

export function sanitizeTimeSignature(value: unknown): TimeSignature {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_TIME_SIGNATURE }
  const data = value as Record<string, unknown>
  const candidate: TimeSignature = {
    beatsPerMeasure: typeof data.beatsPerMeasure === 'number' ? data.beatsPerMeasure : 0,
    beatUnit: (typeof data.beatUnit === 'number' ? data.beatUnit : 0) as BeatUnit,
  }
  return isValidTimeSignature(candidate) ? candidate : { ...DEFAULT_TIME_SIGNATURE }
}

/** Validates a single SongNote; drops malformed entries safely. */
export function sanitizeSongNote(value: unknown): SongNote | null {
  if (typeof value !== 'object' || value === null) return null
  const data = value as Record<string, unknown>

  if (!isNonEmptyString(data.id)) return null
  if (typeof data.startBeat !== 'number' || !Number.isFinite(data.startBeat) || data.startBeat < 0) {
    return null
  }
  if (
    typeof data.durationBeats !== 'number' ||
    !Number.isFinite(data.durationBeats) ||
    data.durationBeats <= 0
  ) {
    return null
  }

  const isRest = Boolean(data.isRest)
  if (!isRest && (typeof data.midi !== 'number' || !isValidMidi(data.midi))) {
    return null
  }

  const note: SongNote = {
    id: data.id.trim(),
    startBeat: data.startBeat,
    durationBeats: data.durationBeats,
    isRest,
  }

  if (!isRest && typeof data.midi === 'number') note.midi = data.midi
  if (typeof data.degree === 'number' && Number.isInteger(data.degree) && data.degree >= 1 && data.degree <= 7) {
    note.degree = data.degree
  }
  if (typeof data.alteration === 'number' && Number.isInteger(data.alteration) && Math.abs(data.alteration) <= 2) {
    note.alteration = data.alteration
  }
  if (typeof data.octaveOffset === 'number' && Number.isInteger(data.octaveOffset) && Math.abs(data.octaveOffset) <= 4) {
    note.octaveOffset = data.octaveOffset
  }
  if (typeof data.velocity === 'number' && Number.isFinite(data.velocity)) {
    note.velocity = clamp01(data.velocity)
  }
  if (typeof data.lyric === 'string' && data.lyric.trim().length > 0) {
    note.lyric = data.lyric.trim()
  }

  return note
}

export function sanitizeVoicePart(value: unknown): VoicePart | null {
  if (typeof value !== 'object' || value === null) return null
  const data = value as Record<string, unknown>

  if (!isNonEmptyString(data.id) || !isVoicePartName(data.name)) return null

  const rawNotes = Array.isArray(data.notes) ? data.notes : []
  const notes: SongNote[] = []
  for (const item of rawNotes) {
    const clean = sanitizeSongNote(item)
    if (clean) notes.push(clean)
  }

  const part: VoicePart = {
    id: data.id.trim(),
    name: data.name,
    notation: typeof data.notation === 'string' ? data.notation : '',
    notes,
    enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
    volume: typeof data.volume === 'number' ? clamp01(data.volume) : 0.8,
    octaveOffset:
      typeof data.octaveOffset === 'number' &&
      Number.isInteger(data.octaveOffset) &&
      Math.abs(data.octaveOffset) <= 3
        ? data.octaveOffset
        : VOICE_PART_RANGES[data.name].defaultOctaveOffset,
  }

  if (isNonEmptyString(data.label)) part.label = data.label.trim()
  return part
}

/** Validates a stored or imported Song document; returns null if id or title is missing. */
export function sanitizeSong(value: unknown): Song | null {
  if (typeof value !== 'object' || value === null) return null
  const data = value as Record<string, unknown>

  if (!isNonEmptyString(data.id) || !isNonEmptyString(data.title)) return null

  const rawParts = Array.isArray(data.parts) ? data.parts : []
  const parts: VoicePart[] = []
  const seenPartIds = new Set<string>()
  for (const item of rawParts) {
    const clean = sanitizeVoicePart(item)
    if (clean && !seenPartIds.has(clean.id)) {
      seenPartIds.add(clean.id)
      parts.push(clean)
    }
  }

  const now = new Date().toISOString()
  const createdAt = isIsoDateString(data.createdAt) ? data.createdAt : now
  const updatedAt = isIsoDateString(data.updatedAt) ? data.updatedAt : createdAt

  const song: Song = {
    id: data.id.trim(),
    title: data.title.trim(),
    keyConfig: sanitizeMusicKeyConfig(data.keyConfig),
    tempoBpm:
      typeof data.tempoBpm === 'number' ? clampTempoBpm(data.tempoBpm) : DEFAULT_TEMPO_BPM,
    timeSignature: sanitizeTimeSignature(data.timeSignature),
    parts: parts.length > 0 ? parts : createDefaultSATBParts(),
    createdAt,
    updatedAt,
  }

  if (isNonEmptyString(data.composer)) song.composer = data.composer.trim()
  if (isNonEmptyString(data.description)) song.description = data.description.trim()

  return song
}

export function sanitizeSongs(value: unknown): Song[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: Song[] = []
  for (const item of value) {
    const clean = sanitizeSong(item)
    if (clean && !seen.has(clean.id)) {
      seen.add(clean.id)
      result.push(clean)
    }
  }
  return result
}

export function loadSongs(storage?: Storage): Song[] {
  return readVersionedStorage<Song[]>(STORAGE_KEYS.songs, {
    storage,
    version: SONG_STORAGE_VERSION,
    fallback: [],
    sanitize: sanitizeSongs,
  })
}

export function saveSongs(songs: readonly Song[], storage?: Storage): boolean {
  return writeVersionedStorage(STORAGE_KEYS.songs, songs, SONG_STORAGE_VERSION, storage)
}
