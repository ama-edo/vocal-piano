import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import { DEFAULT_MUSIC_KEY_CONFIG } from '../engines/music/key'
import type { PracticePreset } from '../types/practice'
import {
  loadPracticePresets,
  sanitizePracticePreset,
  sanitizePracticePresets,
  savePracticePresets,
} from './practicePresetStorage'
import { DEFAULT_DISPLAY_CONFIG, DEFAULT_PIANO_RANGE_CONFIG } from './settingsStorage'

const SAMPLE_PRESET: PracticePreset = {
  id: 'preset-1',
  name: 'Choir Practice — G Major',
  description: 'Standard rehearsal setup',
  keyConfig: { ...DEFAULT_MUSIC_KEY_CONFIG, tonic: 'G', referenceDoMidi: 67 },
  keyboardConfig: { mapping: { ...DEFAULT_KEYBOARD_MAPPING } },
  pianoRange: { ...DEFAULT_PIANO_RANGE_CONFIG },
  displayConfig: { ...DEFAULT_DISPLAY_CONFIG },
  createdAt: '2026-12-12T00:00:00.000Z',
  updatedAt: '2026-12-12T00:00:00.000Z',
}

describe('practicePresetStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves and loads practice presets from localStorage', () => {
    expect(savePracticePresets([SAMPLE_PRESET])).toBe(true)
    expect(loadPracticePresets()).toEqual([SAMPLE_PRESET])
  })

  it('drops corrupt presets missing id or name and deduplicates by id', () => {
    const cleaned = sanitizePracticePresets([
      SAMPLE_PRESET,
      { ...SAMPLE_PRESET, name: 'Duplicate ID' },
      { id: '', name: 'Empty ID' },
      { id: 'preset-2', name: '   ' },
      null,
    ])
    expect(cleaned).toHaveLength(1)
    expect(cleaned[0].name).toBe('Choir Practice — G Major')
  })

  it('sanitizes nested config fields with safe defaults', () => {
    const sanitized = sanitizePracticePreset({
      id: 'p-2',
      name: '  Warm-up  ',
      keyConfig: { tonic: 'INVALID' },
      pianoRange: { startOctave: 7, endOctave: 2 },
      displayConfig: { labelDisplayMode: 'unknown' },
      keyboardConfig: { mapping: { KeyZ: 60, Escape: 61 } },
    })
    expect(sanitized).not.toBeNull()
    expect(sanitized!.name).toBe('Warm-up')
    expect(sanitized!.keyConfig).toEqual(DEFAULT_MUSIC_KEY_CONFIG)
    expect(sanitized!.pianoRange).toEqual(DEFAULT_PIANO_RANGE_CONFIG)
    expect(sanitized!.displayConfig).toEqual(DEFAULT_DISPLAY_CONFIG)
    expect(sanitized!.keyboardConfig.mapping).toEqual({ KeyZ: 60 })
  })
})
