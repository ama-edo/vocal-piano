import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import { DEFAULT_MUSIC_KEY_CONFIG } from '../engines/music/key'
import { DEFAULT_DISPLAY_CONFIG, DEFAULT_PIANO_RANGE_CONFIG } from '../services/settingsStorage'
import { usePracticePresetStore } from './usePracticePresetStore'

const BASE_INPUT = {
  name: 'Vocal Warm-up — C Major',
  description: 'Daily practice',
  keyConfig: DEFAULT_MUSIC_KEY_CONFIG,
  keyboardConfig: { mapping: DEFAULT_KEYBOARD_MAPPING },
  pianoRange: DEFAULT_PIANO_RANGE_CONFIG,
  displayConfig: { ...DEFAULT_DISPLAY_CONFIG, labelDisplayMode: 'solfege' as const },
}

describe('usePracticePresetStore', () => {
  beforeEach(() => {
    usePracticePresetStore.getState().setPresets([])
  })

  it('creates, updates, and deletes practice presets', () => {
    const created = usePracticePresetStore.getState().createPreset(BASE_INPUT)
    expect(created).not.toBeNull()
    expect(usePracticePresetStore.getState().presets).toHaveLength(1)

    const updated = usePracticePresetStore
      .getState()
      .updatePreset(created!.id, { name: 'Choir — C Major', description: '' })
    expect(updated?.name).toBe('Choir — C Major')
    expect(updated?.description).toBeUndefined()

    usePracticePresetStore.getState().deletePreset(created!.id)
    expect(usePracticePresetStore.getState().presets).toHaveLength(0)
  })

  it('rejects blank names on create and update', () => {
    expect(usePracticePresetStore.getState().createPreset({ ...BASE_INPUT, name: '   ' })).toBeNull()

    const created = usePracticePresetStore.getState().createPreset(BASE_INPUT)!
    expect(usePracticePresetStore.getState().updatePreset(created.id, { name: ' ' })).toBeNull()
    expect(usePracticePresetStore.getState().presets[0].name).toBe(BASE_INPUT.name)
  })
})
