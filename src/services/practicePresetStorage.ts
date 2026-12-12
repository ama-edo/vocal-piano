import type { PracticePreset } from '../types/practice'
import {
  readVersionedStorage,
  sanitizeDisplayConfig,
  sanitizeKeyboardConfig,
  sanitizeMusicKeyConfig,
  sanitizePianoRangeConfig,
  STORAGE_KEYS,
  writeVersionedStorage,
} from './settingsStorage'

export const PRACTICE_PRESETS_STORAGE_VERSION = 1

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isIsoDateString(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

/**
 * Validates and sanitizes a single persisted preset. Returns `null` when
 * required identity fields (`id`, `name`) are missing so corrupt entries are
 * safely dropped rather than crashing the app.
 */
export function sanitizePracticePreset(value: unknown): PracticePreset | null {
  if (typeof value !== 'object' || value === null) return null
  const data = value as Record<string, unknown>

  if (!isNonEmptyString(data.id) || !isNonEmptyString(data.name)) return null

  const now = new Date().toISOString()
  const createdAt = isIsoDateString(data.createdAt) ? data.createdAt : now
  const updatedAt = isIsoDateString(data.updatedAt) ? data.updatedAt : createdAt

  const preset: PracticePreset = {
    id: data.id.trim(),
    name: data.name.trim(),
    keyConfig: sanitizeMusicKeyConfig(data.keyConfig),
    keyboardConfig: sanitizeKeyboardConfig(data.keyboardConfig),
    pianoRange: sanitizePianoRangeConfig(data.pianoRange),
    displayConfig: sanitizeDisplayConfig(data.displayConfig),
    createdAt,
    updatedAt,
  }

  if (typeof data.description === 'string' && data.description.trim().length > 0) {
    preset.description = data.description.trim()
  }

  return preset
}

export function sanitizePracticePresets(value: unknown): PracticePreset[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const result: PracticePreset[] = []
  for (const item of value) {
    const preset = sanitizePracticePreset(item)
    if (preset && !seen.has(preset.id)) {
      seen.add(preset.id)
      result.push(preset)
    }
  }
  return result
}

export function loadPracticePresets(storage?: Storage): PracticePreset[] {
  return readVersionedStorage<PracticePreset[]>(STORAGE_KEYS.presets, {
    storage,
    version: PRACTICE_PRESETS_STORAGE_VERSION,
    fallback: [],
    sanitize: sanitizePracticePresets,
  })
}

export function savePracticePresets(presets: readonly PracticePreset[], storage?: Storage): boolean {
  return writeVersionedStorage(
    STORAGE_KEYS.presets,
    presets,
    PRACTICE_PRESETS_STORAGE_VERSION,
    storage,
  )
}
