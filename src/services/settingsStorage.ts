import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import { DEFAULT_MUSIC_KEY_CONFIG } from '../engines/music/key'
import { isValidMidi } from '../engines/music/midi'
import type {
  KeyboardConfig,
  KeyboardKeyValidationResult,
  KeyboardMapping,
  KeyboardMappingConflict,
} from '../types/keyboard'
import type { MusicKeyConfig } from '../types/music'
import {
  ACCIDENTAL_PREFERENCES,
  MINOR_SOLFEGE_CONVENTIONS,
  SCALE_TYPES,
  TONICS,
} from '../types/music'
import type { DisplayConfig, LabelDisplayMode, PianoRangeConfig } from '../types/settings'
import { LABEL_DISPLAY_MODES } from '../types/settings'
import { MAX_END_OCTAVE, MIN_START_OCTAVE } from '../utils/pianoLayout'

export const SETTINGS_STORAGE_VERSION = 1

export const STORAGE_KEYS = {
  music: 'vocal-piano:music-settings',
  keyboard: 'vocal-piano:keyboard-settings',
  pianoRange: 'vocal-piano:piano-range',
  display: 'vocal-piano:display-settings',
  presets: 'vocal-piano:practice-presets',
  songs: 'vocal-piano:songs',
  earTraining: 'vocal-piano:ear-training-stats',
  recordings: 'vocal-piano:recordings',
} as const

export interface VersionedStorageEnvelope<T> {
  version: number
  data: T
}

export interface ReadStorageOptions<T> {
  storage?: Storage
  version: number
  fallback: T
  sanitize: (raw: unknown) => T
  migrate?: (raw: unknown, storedVersion: number) => unknown
}

export const DEFAULT_PIANO_RANGE_CONFIG: PianoRangeConfig = {
  startOctave: 3,
  endOctave: 6,
}

export const DEFAULT_DISPLAY_CONFIG: DisplayConfig = {
  labelDisplayMode: 'both',
  showKeyboardHints: true,
}

export const DEFAULT_KEYBOARD_CONFIG: KeyboardConfig = {
  mapping: { ...DEFAULT_KEYBOARD_MAPPING },
}

const SUPPORTED_PUNCTUATION_CODES = new Set([
  'Semicolon',
  'Quote',
  'Comma',
  'Period',
  'Slash',
  'BracketLeft',
  'BracketRight',
  'Minus',
  'Equal',
  'Backquote',
  'Backslash',
])

const LETTER_OR_DIGIT_CODE = /^(?:Key[A-Z]|Digit[0-9])$/

function getDefaultStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

function oneOf<T extends string>(values: readonly T[], value: unknown, fallback: T): T {
  return values.includes(value as T) ? (value as T) : fallback
}

/**
 * Reads a versioned payload from storage. Missing, corrupt, or unreadable
 * entries fall back safely; older versions pass through `migrate` before
 * `sanitize`.
 */
export function readVersionedStorage<T>(key: string, options: ReadStorageOptions<T>): T {
  const storage = options.storage ?? getDefaultStorage()
  if (!storage) return options.fallback

  let rawText: string | null
  try {
    rawText = storage.getItem(key)
  } catch {
    return options.fallback
  }
  if (!rawText) return options.fallback

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return options.fallback
  }

  if (typeof parsed !== 'object' || parsed === null) return options.fallback
  const record = parsed as Record<string, unknown>

  const hasEnvelope = typeof record.version === 'number' && 'data' in record
  const storedVersion = hasEnvelope ? (record.version as number) : 0
  let payload: unknown = hasEnvelope ? record.data : parsed

  if (storedVersion !== options.version && options.migrate) {
    try {
      payload = options.migrate(payload, storedVersion)
    } catch {
      return options.fallback
    }
  }

  return options.sanitize(payload)
}

/** Writes a versioned payload to storage; returns false if storage is unavailable. */
export function writeVersionedStorage<T>(
  key: string,
  data: T,
  version: number = SETTINGS_STORAGE_VERSION,
  storage: Storage | null = getDefaultStorage(),
): boolean {
  if (!storage) return false
  const envelope: VersionedStorageEnvelope<T> = { version, data }
  try {
    storage.setItem(key, JSON.stringify(envelope))
    return true
  } catch {
    return false
  }
}

export function removeStorageKey(key: string, storage: Storage | null = getDefaultStorage()): void {
  try {
    storage?.removeItem(key)
  } catch {
    // Ignore storage removal errors in restricted environments.
  }
}

/** Validates a MusicKeyConfig object against supported tonics, scales, and MIDI bounds. */
export function sanitizeMusicKeyConfig(value: unknown): MusicKeyConfig {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const d = DEFAULT_MUSIC_KEY_CONFIG
  return {
    tonic: oneOf(TONICS, data.tonic, d.tonic),
    scaleType: oneOf(SCALE_TYPES, data.scaleType, d.scaleType),
    minorSolfegeConvention: oneOf(
      MINOR_SOLFEGE_CONVENTIONS,
      data.minorSolfegeConvention,
      d.minorSolfegeConvention,
    ),
    referenceDoMidi:
      typeof data.referenceDoMidi === 'number' && isValidMidi(data.referenceDoMidi)
        ? data.referenceDoMidi
        : d.referenceDoMidi,
    accidentalPreference: oneOf(
      ACCIDENTAL_PREFERENCES,
      data.accidentalPreference,
      d.accidentalPreference,
    ),
  }
}

/** True when `startOctave` and `endOctave` form a valid non-empty C1–C8 range. */
export function isValidPianoRangeConfig(range: PianoRangeConfig): boolean {
  return (
    Number.isInteger(range.startOctave) &&
    Number.isInteger(range.endOctave) &&
    range.startOctave >= MIN_START_OCTAVE &&
    range.endOctave <= MAX_END_OCTAVE &&
    range.endOctave > range.startOctave
  )
}

export function sanitizePianoRangeConfig(value: unknown): PianoRangeConfig {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_PIANO_RANGE_CONFIG }
  const data = value as Record<string, unknown>
  const start = data.startOctave
  const end = data.endOctave
  if (typeof start !== 'number' || typeof end !== 'number') {
    return { ...DEFAULT_PIANO_RANGE_CONFIG }
  }
  const candidate: PianoRangeConfig = { startOctave: start, endOctave: end }
  return isValidPianoRangeConfig(candidate) ? candidate : { ...DEFAULT_PIANO_RANGE_CONFIG }
}

export function displayModeShowsNotes(mode: LabelDisplayMode): boolean {
  return mode === 'both' || mode === 'note'
}

export function displayModeShowsSolfege(mode: LabelDisplayMode): boolean {
  return mode === 'both' || mode === 'solfege'
}

export function displayModeFromFlags(
  showNoteLabels: boolean,
  showSolfegeLabels: boolean,
): LabelDisplayMode {
  if (showNoteLabels && showSolfegeLabels) return 'both'
  if (showNoteLabels) return 'note'
  if (showSolfegeLabels) return 'solfege'
  return 'none'
}

export function sanitizeDisplayConfig(value: unknown): DisplayConfig {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  return {
    labelDisplayMode: oneOf(
      LABEL_DISPLAY_MODES,
      data.labelDisplayMode,
      DEFAULT_DISPLAY_CONFIG.labelDisplayMode,
    ),
    showKeyboardHints:
      typeof data.showKeyboardHints === 'boolean'
        ? data.showKeyboardHints
        : DEFAULT_DISPLAY_CONFIG.showKeyboardHints,
  }
}

/**
 * Only printable main-keyboard keys (letters, digits, and standard punctuation)
 * are assignable to piano notes. Modifiers, navigation, Escape, Tab, and
 * function keys are excluded to preserve browser and accessibility shortcuts.
 */
export function isSupportedKeyboardCode(code: string): boolean {
  return LETTER_OR_DIGIT_CODE.test(code) || SUPPORTED_PUNCTUATION_CODES.has(code)
}

export function validateKeyboardAssignment(
  code: string,
  midi: number,
): KeyboardKeyValidationResult {
  if (!isSupportedKeyboardCode(code)) return { valid: false, reason: 'unsupported-key' }
  if (!isValidMidi(midi)) return { valid: false, reason: 'invalid-midi' }
  return { valid: true }
}

/** Detects when a physical key is already bound to a different MIDI note. */
export function findDuplicateKeyboardAssignment(
  mapping: KeyboardMapping,
  code: string,
  requestedMidi: number,
): KeyboardMappingConflict | null {
  const existingMidi = mapping[code]
  if (existingMidi === undefined || existingMidi === requestedMidi) return null
  return { code, existingMidi, requestedMidi }
}

export function sanitizeKeyboardMapping(value: unknown): KeyboardMapping {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ...DEFAULT_KEYBOARD_MAPPING }
  }
  const cleaned: Record<string, number> = {}
  for (const [code, midi] of Object.entries(value as Record<string, unknown>)) {
    if (typeof midi === 'number' && validateKeyboardAssignment(code, midi).valid) {
      cleaned[code] = midi
    }
  }
  return cleaned
}

export function sanitizeKeyboardConfig(value: unknown): KeyboardConfig {
  if (typeof value !== 'object' || value === null) {
    return { mapping: { ...DEFAULT_KEYBOARD_MAPPING } }
  }
  const data = value as Record<string, unknown>
  if (!('mapping' in data) || typeof data.mapping !== 'object' || data.mapping === null) {
    return { mapping: { ...DEFAULT_KEYBOARD_MAPPING } }
  }
  return { mapping: sanitizeKeyboardMapping(data.mapping) }
}

/** Loads keyboard mapping from versioned localStorage; migrates raw maps if version 0. */
export function loadKeyboardConfig(storage?: Storage): KeyboardConfig {
  return readVersionedStorage<KeyboardConfig>(STORAGE_KEYS.keyboard, {
    storage,
    version: SETTINGS_STORAGE_VERSION,
    fallback: { mapping: { ...DEFAULT_KEYBOARD_MAPPING } },
    migrate: (raw, storedVersion) => {
      if (storedVersion === 0 && typeof raw === 'object' && raw !== null && !('mapping' in raw)) {
        return { mapping: raw }
      }
      return raw
    },
    sanitize: sanitizeKeyboardConfig,
  })
}

export function saveKeyboardConfig(config: KeyboardConfig, storage?: Storage): boolean {
  return writeVersionedStorage(STORAGE_KEYS.keyboard, config, SETTINGS_STORAGE_VERSION, storage)
}

/** Loads visible piano octave range; migrates legacy `{ startOctave, octaveCount }` payloads. */
export function loadPianoRangeConfig(storage?: Storage): PianoRangeConfig {
  return readVersionedStorage<PianoRangeConfig>(STORAGE_KEYS.pianoRange, {
    storage,
    version: SETTINGS_STORAGE_VERSION,
    fallback: { ...DEFAULT_PIANO_RANGE_CONFIG },
    migrate: (raw) => {
      if (typeof raw === 'object' && raw !== null) {
        const record = raw as Record<string, unknown>
        if (
          typeof record.startOctave === 'number' &&
          typeof record.octaveCount === 'number' &&
          typeof record.endOctave !== 'number'
        ) {
          return {
            startOctave: record.startOctave,
            endOctave: record.startOctave + record.octaveCount,
          }
        }
      }
      return raw
    },
    sanitize: sanitizePianoRangeConfig,
  })
}

export function savePianoRangeConfig(config: PianoRangeConfig, storage?: Storage): boolean {
  return writeVersionedStorage(STORAGE_KEYS.pianoRange, config, SETTINGS_STORAGE_VERSION, storage)
}

/** Loads display settings; migrates legacy `{ showNoteLabels, showSolfegeLabels }` payloads. */
export function loadDisplayConfig(storage?: Storage): DisplayConfig {
  return readVersionedStorage<DisplayConfig>(STORAGE_KEYS.display, {
    storage,
    version: SETTINGS_STORAGE_VERSION,
    fallback: { ...DEFAULT_DISPLAY_CONFIG },
    migrate: (raw) => {
      if (typeof raw === 'object' && raw !== null) {
        const record = raw as Record<string, unknown>
        if (
          typeof record.labelDisplayMode !== 'string' &&
          (typeof record.showNoteLabels === 'boolean' || typeof record.showSolfegeLabels === 'boolean')
        ) {
          return {
            labelDisplayMode: displayModeFromFlags(
              record.showNoteLabels !== false,
              record.showSolfegeLabels !== false,
            ),
            showKeyboardHints:
              typeof record.showKeyboardHints === 'boolean'
                ? record.showKeyboardHints
                : DEFAULT_DISPLAY_CONFIG.showKeyboardHints,
          }
        }
      }
      return raw
    },
    sanitize: sanitizeDisplayConfig,
  })
}

export function saveDisplayConfig(config: DisplayConfig, storage?: Storage): boolean {
  return writeVersionedStorage(STORAGE_KEYS.display, config, SETTINGS_STORAGE_VERSION, storage)
}
