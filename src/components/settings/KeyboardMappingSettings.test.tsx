import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_KEYBOARD_MAPPING } from '../../engines/keyboard/keyboardMapping'
import { useKeyboardStore } from '../../stores/useKeyboardStore'
import { KeyboardMappingSettings } from './KeyboardMappingSettings'

describe('KeyboardMappingSettings', () => {
  beforeEach(() => {
    useKeyboardStore.getState().resetMapping()
    useKeyboardStore.getState().setCapturingKey(false)
  })

  it('displays the current default keyboard mapping', () => {
    render(<KeyboardMappingSettings />)
    expect(screen.getByTestId('mapping-row-KeyA')).toHaveTextContent('C4')
    expect(screen.getByTestId('mapping-row-KeyA')).toHaveTextContent('A')
    expect(screen.getByRole('button', { name: /reset to default/i })).toBeDisabled()
  })

  it('allows assigning a physical key to a new piano note', () => {
    render(<KeyboardMappingSettings />)
    fireEvent.change(screen.getByLabelText('Add note'), { target: { value: '74' } }) // D5
    fireEvent.click(screen.getByRole('button', { name: /assign key/i }))

    expect(useKeyboardStore.getState().isCapturingKey).toBe(true)
    fireEvent.keyDown(window, { code: 'KeyL' })

    expect(useKeyboardStore.getState().isCapturingKey).toBe(false)
    expect(useKeyboardStore.getState().mapping.KeyL).toBe(74)
    expect(screen.getByTestId('mapping-row-KeyL')).toHaveTextContent('D5')
  })

  it('allows changing an existing assignment and resetting to default', () => {
    render(<KeyboardMappingSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Change key for C4' }))
    fireEvent.keyDown(window, { code: 'KeyZ' })

    expect(useKeyboardStore.getState().mapping.KeyA).toBeUndefined()
    expect(useKeyboardStore.getState().mapping.KeyZ).toBe(60)
    expect(screen.getByTestId('mapping-row-KeyZ')).toHaveTextContent('C4')

    const resetBtn = screen.getByRole('button', { name: /reset to default/i })
    expect(resetBtn).toBeEnabled()
    fireEvent.click(resetBtn)
    expect(useKeyboardStore.getState().mapping).toEqual(DEFAULT_KEYBOARD_MAPPING)
  })

  it('detects duplicate assignments and lets the user reassign or cancel', () => {
    render(<KeyboardMappingSettings />)
    fireEvent.change(screen.getByLabelText('Add note'), { target: { value: '74' } }) // D5
    fireEvent.click(screen.getByRole('button', { name: /assign key/i }))
    fireEvent.keyDown(window, { code: 'KeyA' }) // already bound to C4

    const alert = screen.getByTestId('duplicate-conflict-alert')
    expect(alert).toHaveTextContent('C4')
    expect(alert).toHaveTextContent('D5')

    // Cancel keeps original mapping intact
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(useKeyboardStore.getState().mapping.KeyA).toBe(60)

    // Trigger conflict again and confirm reassign
    fireEvent.click(screen.getByRole('button', { name: /assign key/i }))
    fireEvent.keyDown(window, { code: 'KeyA' })
    fireEvent.click(screen.getByRole('button', { name: 'Reassign' }))
    expect(useKeyboardStore.getState().mapping.KeyA).toBe(74)
  })

  it('prevents unsupported keys from being assigned and allows Escape to cancel', () => {
    render(<KeyboardMappingSettings />)
    fireEvent.click(screen.getByRole('button', { name: 'Change key for C4' }))
    fireEvent.keyDown(window, { code: 'Tab' })

    expect(screen.getByRole('alert')).toHaveTextContent('Unsupported key "Tab"')
    expect(useKeyboardStore.getState().mapping.KeyA).toBe(60)
    expect(useKeyboardStore.getState().isCapturingKey).toBe(true)

    fireEvent.keyDown(window, { code: 'Escape' })
    expect(useKeyboardStore.getState().isCapturingKey).toBe(false)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
