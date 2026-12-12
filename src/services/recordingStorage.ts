import { isValidMidi } from '../engines/music/midi'
import type { PianoNoteEvent, PianoRecording } from '../types/recording'
import {
  readVersionedStorage,
  STORAGE_KEYS,
  writeVersionedStorage,
} from './settingsStorage'

export const RECORDING_STORAGE_VERSION = 1

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isIsoDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

export function sanitizePianoNoteEvent(value: unknown): PianoNoteEvent | null {
  if (typeof value !== 'object' || value === null) return null
  const data = value as Record<string, unknown>

  if (!isNonEmptyString(data.id)) return null
  if (typeof data.midi !== 'number' || !isValidMidi(data.midi)) return null
  if (typeof data.startTimeMs !== 'number' || !Number.isFinite(data.startTimeMs) || data.startTimeMs < 0) {
    return null
  }
  if (typeof data.durationMs !== 'number' || !Number.isFinite(data.durationMs) || data.durationMs <= 0) {
    return null
  }
  const velocity =
    typeof data.velocity === 'number' && Number.isFinite(data.velocity)
      ? Math.min(Math.max(data.velocity, 0), 1)
      : 0.8

  return {
    id: data.id.trim(),
    midi: data.midi,
    startTimeMs: Math.round(data.startTimeMs),
    durationMs: Math.round(data.durationMs),
    velocity,
  }
}

export function sanitizePianoRecording(value: unknown): PianoRecording | null {
  if (typeof value !== 'object' || value === null) return null
  const data = value as Record<string, unknown>

  if (!isNonEmptyString(data.id) || !isNonEmptyString(data.name)) return null

  const rawEvents = Array.isArray(data.events) ? data.events : []
  const events: PianoNoteEvent[] = []
  const seenEventIds = new Set<string>()
  for (const item of rawEvents) {
    const clean = sanitizePianoNoteEvent(item)
    if (clean && !seenEventIds.has(clean.id)) {
      seenEventIds.add(clean.id)
      events.push(clean)
    }
  }
  events.sort((a, b) => a.startTimeMs - b.startTimeMs || a.midi - b.midi)

  const maxEventEnd = events.reduce((max, ev) => Math.max(max, ev.startTimeMs + ev.durationMs), 0)
  const durationMs =
    typeof data.durationMs === 'number' && Number.isFinite(data.durationMs) && data.durationMs >= maxEventEnd
      ? Math.round(data.durationMs)
      : maxEventEnd

  const now = new Date().toISOString()
  const createdAt = isIsoDateString(data.createdAt) ? data.createdAt : now
  const updatedAt = isIsoDateString(data.updatedAt) ? data.updatedAt : createdAt

  return {
    id: data.id.trim(),
    name: data.name.trim(),
    createdAt,
    updatedAt,
    durationMs,
    events,
  }
}

export function sanitizePianoRecordings(value: unknown): PianoRecording[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: PianoRecording[] = []
  for (const item of value) {
    const clean = sanitizePianoRecording(item)
    if (clean && !seen.has(clean.id)) {
      seen.add(clean.id)
      result.push(clean)
    }
  }
  return result
}

export function loadRecordings(storage?: Storage): PianoRecording[] {
  return readVersionedStorage<PianoRecording[]>(STORAGE_KEYS.recordings, {
    storage,
    version: RECORDING_STORAGE_VERSION,
    fallback: [],
    sanitize: sanitizePianoRecordings,
  })
}

export function saveRecordings(recordings: readonly PianoRecording[], storage?: Storage): boolean {
  return writeVersionedStorage(
    STORAGE_KEYS.recordings,
    recordings,
    RECORDING_STORAGE_VERSION,
    storage,
  )
}
