import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isEditableTarget, KeyboardEngine } from './KeyboardEngine'
import { DEFAULT_KEYBOARD_MAPPING, getKeyboardHints } from './keyboardMapping'

function key(type: 'keydown' | 'keyup', code: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent(type, { code, bubbles: true, cancelable: true, ...init })
  window.dispatchEvent(event)
  return event
}

describe('KeyboardEngine', () => {
  const onNoteOn = vi.fn()
  const onNoteOff = vi.fn()
  let engine: KeyboardEngine

  beforeEach(() => {
    onNoteOn.mockReset()
    onNoteOff.mockReset()
    engine = new KeyboardEngine({ mapping: DEFAULT_KEYBOARD_MAPPING, onNoteOn, onNoteOff })
    engine.attach()
  })

  afterEach(() => {
    engine.detach()
    document.body.innerHTML = ''
  })

  it('keydown triggers the mapped note', () => {
    const event = key('keydown', 'KeyA')
    expect(onNoteOn).toHaveBeenCalledWith(60, 'keyboard:KeyA')
    expect(event.defaultPrevented).toBe(true)
  })

  it('keyup releases the note', () => {
    key('keydown', 'KeyH')
    key('keyup', 'KeyH')
    expect(onNoteOff).toHaveBeenCalledWith(69, 'keyboard:KeyH')
  })

  it('ignores auto-repeat and repeated keydown events', () => {
    key('keydown', 'KeyA')
    key('keydown', 'KeyA', { repeat: true })
    key('keydown', 'KeyA')
    expect(onNoteOn).toHaveBeenCalledTimes(1)
  })

  it('supports several keys held simultaneously', () => {
    key('keydown', 'KeyA')
    key('keydown', 'KeyD')
    key('keydown', 'KeyG')
    expect(onNoteOn.mock.calls.map(([midi]) => midi)).toEqual([60, 64, 67])
    expect(engine.getHeldKeys()).toEqual(['KeyA', 'KeyD', 'KeyG'])

    key('keyup', 'KeyD')
    expect(onNoteOff).toHaveBeenCalledExactlyOnceWith(64, 'keyboard:KeyD')
    expect(engine.getHeldKeys()).toEqual(['KeyA', 'KeyG'])
  })

  it('maps every default key to the documented note', () => {
    const expected: Record<string, number> = {
      KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66,
      KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72,
    }
    for (const code of Object.keys(expected)) key('keydown', code)
    expect(onNoteOn.mock.calls.map(([midi]) => midi)).toEqual(Object.values(expected))
  })

  it('window blur releases all held notes', () => {
    key('keydown', 'KeyA')
    key('keydown', 'KeyW')
    window.dispatchEvent(new Event('blur'))
    expect(onNoteOff.mock.calls).toEqual([
      [60, 'keyboard:KeyA'],
      [61, 'keyboard:KeyW'],
    ])
    expect(engine.getHeldKeys()).toEqual([])
    // Key can be pressed again afterwards.
    key('keydown', 'KeyA')
    expect(onNoteOn).toHaveBeenCalledTimes(3)
  })

  it('hiding the tab releases held notes', () => {
    key('keydown', 'KeyA')
    const spy = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(onNoteOff).toHaveBeenCalledWith(60, 'keyboard:KeyA')
    spy.mockRestore()
  })

  it('ignores unmapped keys and shortcuts with modifiers', () => {
    key('keydown', 'KeyZ')
    key('keydown', 'KeyA', { ctrlKey: true })
    key('keydown', 'KeyS', { metaKey: true })
    expect(onNoteOn).not.toHaveBeenCalled()
  })

  it('ignores keys typed into text fields', () => {
    const input = document.createElement('input')
    document.body.append(input)
    input.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }))
    expect(onNoteOn).not.toHaveBeenCalled()
  })

  it('still releases a held key when keyup happens inside a text field', () => {
    key('keydown', 'KeyA')
    const input = document.createElement('input')
    document.body.append(input)
    input.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA', bubbles: true }))
    expect(onNoteOff).toHaveBeenCalledWith(60, 'keyboard:KeyA')
  })

  it('detach removes listeners and releases held notes', () => {
    key('keydown', 'KeyA')
    engine.detach()
    expect(onNoteOff).toHaveBeenCalledWith(60, 'keyboard:KeyA')
    key('keydown', 'KeyS')
    expect(onNoteOn).toHaveBeenCalledTimes(1)
  })

  it('setMapping releases held notes and applies the new mapping immediately', () => {
    key('keydown', 'KeyA')
    engine.setMapping({ KeyZ: 48 })
    expect(onNoteOff).toHaveBeenCalledWith(60, 'keyboard:KeyA')

    key('keydown', 'KeyA')
    key('keydown', 'KeyZ')
    expect(onNoteOn.mock.calls).toEqual([
      [60, 'keyboard:KeyA'],
      [48, 'keyboard:KeyZ'],
    ])
  })

  it('setEnabled(false) pauses input and releases held notes', () => {
    key('keydown', 'KeyA')
    engine.setEnabled(false)
    expect(onNoteOff).toHaveBeenCalledWith(60, 'keyboard:KeyA')

    key('keydown', 'KeyS')
    expect(onNoteOn).toHaveBeenCalledTimes(1)

    engine.setEnabled(true)
    key('keydown', 'KeyS')
    expect(onNoteOn).toHaveBeenCalledTimes(2)
  })
})

describe('isEditableTarget', () => {
  it('detects text-entry elements only', () => {
    const text = document.createElement('input')
    const range = Object.assign(document.createElement('input'), { type: 'range' })
    const checkbox = Object.assign(document.createElement('input'), { type: 'checkbox' })
    const editable = document.createElement('div')
    editable.contentEditable = 'true'
    expect(isEditableTarget(text)).toBe(true)
    expect(isEditableTarget(document.createElement('textarea'))).toBe(true)
    expect(isEditableTarget(document.createElement('select'))).toBe(true)
    expect(isEditableTarget(range)).toBe(false)
    expect(isEditableTarget(checkbox)).toBe(false)
    expect(isEditableTarget(document.createElement('button'))).toBe(false)
    expect(isEditableTarget(null)).toBe(false)
  })
})

describe('getKeyboardHints', () => {
  it('builds MIDI → key label hints', () => {
    const hints = getKeyboardHints(DEFAULT_KEYBOARD_MAPPING)
    expect(hints.get(60)).toBe('A')
    expect(hints.get(61)).toBe('W')
    expect(hints.get(72)).toBe('K')
    expect(hints.get(59)).toBeUndefined()
  })
})
