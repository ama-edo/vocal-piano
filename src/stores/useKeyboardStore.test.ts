import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import { useKeyboardStore } from './useKeyboardStore'

describe('useKeyboardStore', () => {
  beforeEach(() => {
    useKeyboardStore.getState().resetMapping()
  })

  it('starts with the default keyboard mapping', () => {
    expect(useKeyboardStore.getState().mapping).toEqual(DEFAULT_KEYBOARD_MAPPING)
  })

  it('assigns new keys and reports replaced MIDI on duplicate physical keys', () => {
    expect(useKeyboardStore.getState().assignKey('KeyZ', 48)).toEqual({ ok: true })
    expect(useKeyboardStore.getState().mapping.KeyZ).toBe(48)

    expect(useKeyboardStore.getState().assignKey('KeyA', 62)).toEqual({
      ok: true,
      replacedMidi: 60,
    })
    expect(useKeyboardStore.getState().mapping.KeyA).toBe(62)
  })

  it('rejects unsupported keys and invalid MIDI numbers', () => {
    expect(useKeyboardStore.getState().assignKey('Escape', 60)).toEqual({
      ok: false,
      reason: 'unsupported-key',
    })
    expect(useKeyboardStore.getState().assignKey('KeyZ', -1)).toEqual({
      ok: false,
      reason: 'invalid-midi',
    })
  })

  it('unassigns by code or MIDI and resets to defaults', () => {
    useKeyboardStore.getState().unassignKey('KeyA')
    expect(useKeyboardStore.getState().mapping.KeyA).toBeUndefined()

    useKeyboardStore.getState().unassignMidi(62)
    expect(useKeyboardStore.getState().mapping.KeyS).toBeUndefined()

    useKeyboardStore.getState().resetMapping()
    expect(useKeyboardStore.getState().mapping).toEqual(DEFAULT_KEYBOARD_MAPPING)
  })
})
