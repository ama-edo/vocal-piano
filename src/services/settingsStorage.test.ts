import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import {
  DEFAULT_DISPLAY_CONFIG,
  DEFAULT_PIANO_RANGE_CONFIG,
  displayModeFromFlags,
  displayModeShowsNotes,
  displayModeShowsSolfege,
  findDuplicateKeyboardAssignment,
  isSupportedKeyboardCode,
  isValidPianoRangeConfig,
  loadDisplayConfig,
  loadKeyboardConfig,
  loadPianoRangeConfig,
  readVersionedStorage,
  removeStorageKey,
  sanitizeDisplayConfig,
  sanitizeKeyboardConfig,
  sanitizeKeyboardMapping,
  sanitizePianoRangeConfig,
  saveDisplayConfig,
  saveKeyboardConfig,
  savePianoRangeConfig,
  SETTINGS_STORAGE_VERSION,
  STORAGE_KEYS,
  validateKeyboardAssignment,
  writeVersionedStorage,
} from './settingsStorage'

describe('versioned storage helpers', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('writes and reads versioned payloads', () => {
    const saved = writeVersionedStorage('test:key', { count: 42 }, 1)
    expect(saved).toBe(true)

    const loaded = readVersionedStorage('test:key', {
      version: 1,
      fallback: { count: 0 },
      sanitize: (raw) => {
        const record = raw as Record<string, unknown>
        return { count: typeof record.count === 'number' ? record.count : 0 }
      },
    })
    expect(loaded).toEqual({ count: 42 })
  })

  it('returns fallback when key is missing or contains invalid JSON', () => {
    const opts = {
      version: 1,
      fallback: { ok: true },
      sanitize: () => ({ ok: false }),
    }
    expect(readVersionedStorage('test:missing', opts)).toEqual({ ok: true })

    localStorage.setItem('test:corrupt', '{not-json')
    expect(readVersionedStorage('test:corrupt', opts)).toEqual({ ok: true })
  })

  it('migrates older schema versions before sanitizing', () => {
    writeVersionedStorage('test:migrated', { showNotes: true, showSolfege: false }, 1)

    const loaded = readVersionedStorage('test:migrated', {
      version: 2,
      fallback: DEFAULT_DISPLAY_CONFIG,
      migrate: (raw, storedVersion) => {
        if (storedVersion === 1 && typeof raw === 'object' && raw !== null) {
          const old = raw as { showNotes?: boolean; showSolfege?: boolean }
          return {
            labelDisplayMode: displayModeFromFlags(Boolean(old.showNotes), Boolean(old.showSolfege)),
            showKeyboardHints: true,
          }
        }
        return raw
      },
      sanitize: sanitizeDisplayConfig,
    })

    expect(loaded).toEqual({ labelDisplayMode: 'note', showKeyboardHints: true })
  })

  it('removes keys cleanly', () => {
    writeVersionedStorage('test:remove', { a: 1 }, SETTINGS_STORAGE_VERSION)
    removeStorageKey('test:remove')
    expect(localStorage.getItem('test:remove')).toBeNull()
  })
})

describe('piano range validation', () => {
  it('accepts valid C1–C8 ranges where endOctave > startOctave', () => {
    expect(isValidPianoRangeConfig({ startOctave: 3, endOctave: 6 })).toBe(true)
    expect(isValidPianoRangeConfig({ startOctave: 1, endOctave: 8 })).toBe(true)
    expect(isValidPianoRangeConfig({ startOctave: 4, endOctave: 5 })).toBe(true)
  })

  it('rejects inverted, empty, out-of-bounds, and non-integer ranges', () => {
    expect(isValidPianoRangeConfig({ startOctave: 5, endOctave: 5 })).toBe(false)
    expect(isValidPianoRangeConfig({ startOctave: 6, endOctave: 3 })).toBe(false)
    expect(isValidPianoRangeConfig({ startOctave: 0, endOctave: 4 })).toBe(false)
    expect(isValidPianoRangeConfig({ startOctave: 3, endOctave: 9 })).toBe(false)
    expect(isValidPianoRangeConfig({ startOctave: 3.5, endOctave: 6 })).toBe(false)
  })

  it('sanitizes invalid range inputs back to default C3–C6', () => {
    expect(sanitizePianoRangeConfig({ startOctave: 6, endOctave: 2 })).toEqual(
      DEFAULT_PIANO_RANGE_CONFIG,
    )
    expect(sanitizePianoRangeConfig(null)).toEqual(DEFAULT_PIANO_RANGE_CONFIG)
    expect(sanitizePianoRangeConfig({ startOctave: 2, endOctave: 5 })).toEqual({
      startOctave: 2,
      endOctave: 5,
    })
  })
})

describe('display config helpers', () => {
  it('maps between labelDisplayMode and note/solfege flags', () => {
    expect(displayModeShowsNotes('both')).toBe(true)
    expect(displayModeShowsSolfege('both')).toBe(true)
    expect(displayModeShowsNotes('note')).toBe(true)
    expect(displayModeShowsSolfege('note')).toBe(false)
    expect(displayModeShowsNotes('solfege')).toBe(false)
    expect(displayModeShowsSolfege('solfege')).toBe(true)
    expect(displayModeShowsNotes('none')).toBe(false)
    expect(displayModeShowsSolfege('none')).toBe(false)

    expect(displayModeFromFlags(true, true)).toBe('both')
    expect(displayModeFromFlags(true, false)).toBe('note')
    expect(displayModeFromFlags(false, true)).toBe('solfege')
    expect(displayModeFromFlags(false, false)).toBe('none')
  })

  it('sanitizes invalid display configs', () => {
    expect(sanitizeDisplayConfig({ labelDisplayMode: 'invalid', showKeyboardHints: 'yes' })).toEqual(
      DEFAULT_DISPLAY_CONFIG,
    )
    expect(sanitizeDisplayConfig({ labelDisplayMode: 'solfege', showKeyboardHints: false })).toEqual(
      { labelDisplayMode: 'solfege', showKeyboardHints: false },
    )
  })
})

describe('keyboard mapping validation', () => {
  it('accepts letters, digits, and standard punctuation; rejects modifiers & system keys', () => {
    expect(isSupportedKeyboardCode('KeyA')).toBe(true)
    expect(isSupportedKeyboardCode('Digit1')).toBe(true)
    expect(isSupportedKeyboardCode('Semicolon')).toBe(true)
    expect(isSupportedKeyboardCode('Escape')).toBe(false)
    expect(isSupportedKeyboardCode('Tab')).toBe(false)
    expect(isSupportedKeyboardCode('Space')).toBe(false)
    expect(isSupportedKeyboardCode('ShiftLeft')).toBe(false)
    expect(isSupportedKeyboardCode('F1')).toBe(false)
  })

  it('validates code and MIDI bounds', () => {
    expect(validateKeyboardAssignment('KeyA', 60)).toEqual({ valid: true })
    expect(validateKeyboardAssignment('Escape', 60)).toEqual({
      valid: false,
      reason: 'unsupported-key',
    })
    expect(validateKeyboardAssignment('KeyA', 128)).toEqual({
      valid: false,
      reason: 'invalid-midi',
    })
  })

  it('detects duplicate physical key assignments', () => {
    expect(findDuplicateKeyboardAssignment(DEFAULT_KEYBOARD_MAPPING, 'KeyA', 62)).toEqual({
      code: 'KeyA',
      existingMidi: 60,
      requestedMidi: 62,
    })
    // Re-assigning the same MIDI is not a conflict.
    expect(findDuplicateKeyboardAssignment(DEFAULT_KEYBOARD_MAPPING, 'KeyA', 60)).toBeNull()
    expect(findDuplicateKeyboardAssignment(DEFAULT_KEYBOARD_MAPPING, 'KeyZ', 60)).toBeNull()
  })

  it('sanitizes keyboard mappings by dropping invalid entries', () => {
    expect(
      sanitizeKeyboardMapping({ KeyA: 60, Escape: 61, KeyB: 999, KeyC: 'bad' }),
    ).toEqual({ KeyA: 60 })
    expect(sanitizeKeyboardConfig(null)).toEqual({ mapping: DEFAULT_KEYBOARD_MAPPING })
  })
})

describe('typed settings persistence and migrations', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves and loads keyboard, piano range, and display settings', () => {
    saveKeyboardConfig({ mapping: { KeyZ: 48 } })
    savePianoRangeConfig({ startOctave: 2, endOctave: 5 })
    saveDisplayConfig({ labelDisplayMode: 'solfege', showKeyboardHints: false })

    expect(loadKeyboardConfig()).toEqual({ mapping: { KeyZ: 48 } })
    expect(loadPianoRangeConfig()).toEqual({ startOctave: 2, endOctave: 5 })
    expect(loadDisplayConfig()).toEqual({ labelDisplayMode: 'solfege', showKeyboardHints: false })
  })

  it('falls back to defaults when storage is empty or corrupted', () => {
    expect(loadKeyboardConfig()).toEqual({ mapping: DEFAULT_KEYBOARD_MAPPING })
    expect(loadPianoRangeConfig()).toEqual(DEFAULT_PIANO_RANGE_CONFIG)
    expect(loadDisplayConfig()).toEqual(DEFAULT_DISPLAY_CONFIG)

    localStorage.setItem(STORAGE_KEYS.keyboard, 'corrupt{{{')
    localStorage.setItem(STORAGE_KEYS.pianoRange, '{"version":1,"data":{"startOctave":7,"endOctave":2}}')
    localStorage.setItem(STORAGE_KEYS.display, 'null')

    expect(loadKeyboardConfig()).toEqual({ mapping: DEFAULT_KEYBOARD_MAPPING })
    expect(loadPianoRangeConfig()).toEqual(DEFAULT_PIANO_RANGE_CONFIG)
    expect(loadDisplayConfig()).toEqual(DEFAULT_DISPLAY_CONFIG)
  })

  it('migrates legacy unversioned payloads cleanly', () => {
    // Legacy raw keyboard map
    localStorage.setItem(STORAGE_KEYS.keyboard, JSON.stringify({ KeyQ: 60 }))
    expect(loadKeyboardConfig()).toEqual({ mapping: { KeyQ: 60 } })

    // Legacy { startOctave, octaveCount } range
    localStorage.setItem(
      STORAGE_KEYS.pianoRange,
      JSON.stringify({ startOctave: 2, octaveCount: 2 }),
    )
    expect(loadPianoRangeConfig()).toEqual({ startOctave: 2, endOctave: 4 })

    // Legacy { showNoteLabels, showSolfegeLabels } display flags
    localStorage.setItem(
      STORAGE_KEYS.display,
      JSON.stringify({ showNoteLabels: true, showSolfegeLabels: false, showKeyboardHints: false }),
    )
    expect(loadDisplayConfig()).toEqual({ labelDisplayMode: 'note', showKeyboardHints: false })
  })
})
