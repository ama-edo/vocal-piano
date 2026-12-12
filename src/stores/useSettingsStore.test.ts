import { beforeEach, describe, expect, it } from 'vitest'
import { toDisplayConfig, useSettingsStore } from './useSettingsStore'

describe('useSettingsStore', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDisplaySettings()
  })

  it('defaults to both labels and keyboard hints enabled', () => {
    const state = useSettingsStore.getState()
    expect(state.labelDisplayMode).toBe('both')
    expect(state.showNoteLabels).toBe(true)
    expect(state.showSolfegeLabels).toBe(true)
    expect(state.showKeyboardHints).toBe(true)
  })

  it('syncs boolean flags when labelDisplayMode changes', () => {
    useSettingsStore.getState().setLabelDisplayMode('note')
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'note',
      showNoteLabels: true,
      showSolfegeLabels: false,
    })

    useSettingsStore.getState().setLabelDisplayMode('solfege')
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'solfege',
      showNoteLabels: false,
      showSolfegeLabels: true,
    })

    useSettingsStore.getState().setLabelDisplayMode('none')
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'none',
      showNoteLabels: false,
      showSolfegeLabels: false,
    })
  })

  it('syncs labelDisplayMode when legacy boolean toggles are used', () => {
    useSettingsStore.getState().setShowSolfegeLabels(false)
    expect(useSettingsStore.getState().labelDisplayMode).toBe('note')

    useSettingsStore.getState().setShowNoteLabels(false)
    expect(useSettingsStore.getState().labelDisplayMode).toBe('none')

    useSettingsStore.getState().setShowSolfegeLabels(true)
    expect(useSettingsStore.getState().labelDisplayMode).toBe('solfege')
  })

  it('applies DisplayConfig and exports via toDisplayConfig', () => {
    useSettingsStore.getState().setDisplayConfig({
      labelDisplayMode: 'solfege',
      showKeyboardHints: false,
    })
    expect(toDisplayConfig(useSettingsStore.getState())).toEqual({
      labelDisplayMode: 'solfege',
      showKeyboardHints: false,
    })
  })
})
