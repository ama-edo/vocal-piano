import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { DisplaySettings } from './DisplaySettings'

describe('DisplaySettings', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetDisplaySettings()
  })

  it('defaults to Both label mode with keyboard hints enabled and reset disabled', () => {
    render(<DisplaySettings />)
    expect(screen.getByRole('radio', { name: 'Both' })).toBeChecked()
    expect(screen.getByLabelText('Show keyboard keys')).toBeChecked()
    expect(screen.getByRole('button', { name: /reset display/i })).toBeDisabled()
  })

  it('switches between Note, Solfege, None, and Both label modes', () => {
    render(<DisplaySettings />)

    fireEvent.click(screen.getByRole('radio', { name: 'Note' }))
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'note',
      showNoteLabels: true,
      showSolfegeLabels: false,
    })

    fireEvent.click(screen.getByRole('radio', { name: 'Solfege' }))
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'solfege',
      showNoteLabels: false,
      showSolfegeLabels: true,
    })

    fireEvent.click(screen.getByRole('radio', { name: 'None' }))
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'none',
      showNoteLabels: false,
      showSolfegeLabels: false,
    })

    fireEvent.click(screen.getByRole('radio', { name: 'Both' }))
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'both',
      showNoteLabels: true,
      showSolfegeLabels: true,
    })
  })

  it('toggles keyboard hints and resets display settings to defaults', () => {
    render(<DisplaySettings />)
    fireEvent.click(screen.getByRole('radio', { name: 'Solfege' }))
    fireEvent.click(screen.getByLabelText('Show keyboard keys'))

    expect(useSettingsStore.getState().showKeyboardHints).toBe(false)
    const resetBtn = screen.getByRole('button', { name: /reset display/i })
    expect(resetBtn).toBeEnabled()

    fireEvent.click(resetBtn)
    expect(useSettingsStore.getState()).toMatchObject({
      labelDisplayMode: 'both',
      showNoteLabels: true,
      showSolfegeLabels: true,
      showKeyboardHints: true,
    })
    expect(resetBtn).toBeDisabled()
  })
})
