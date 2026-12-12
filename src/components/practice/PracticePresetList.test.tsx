import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetAllPracticeSettings } from '../../services/practicePresetActions'
import { useKeyboardStore } from '../../stores/useKeyboardStore'
import { useMusicStore } from '../../stores/useMusicStore'
import { toPianoRangeConfig, usePianoStore } from '../../stores/usePianoStore'
import { usePracticePresetStore } from '../../stores/usePracticePresetStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { PracticePresetList } from './PracticePresetList'

describe('PracticePresetList', () => {
  beforeEach(() => {
    localStorage.clear()
    resetAllPracticeSettings()
    usePracticePresetStore.getState().setPresets([])
  })

  it('creates a preset from current settings, resets settings, and applies the preset back', () => {
    // Customize all 4 configuration domains
    useMusicStore.getState().setTonic('G')
    useMusicStore.getState().setReferenceDo(67)
    usePianoStore.getState().setPianoRange({ startOctave: 2, endOctave: 5 })
    useSettingsStore.getState().setLabelDisplayMode('solfege')
    useKeyboardStore.getState().replaceKeyAssignment('KeyA', 'KeyZ', 60)

    render(<PracticePresetList />)

    // Blank name is rejected
    fireEvent.click(screen.getByRole('button', { name: /save current settings/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Save preset' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/required/i)

    // Save valid preset
    fireEvent.change(screen.getByLabelText('Preset name'), {
      target: { value: 'Choir Practice — G Major' },
    })
    fireEvent.change(screen.getByLabelText('Description (optional)'), {
      target: { value: 'Sunday rehearsal' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save preset' }))

    expect(screen.getByText('Choir Practice — G Major')).toBeInTheDocument()
    expect(screen.getByText('Sunday rehearsal')).toBeInTheDocument()
    expect(screen.getByText('G Major')).toBeInTheDocument()
    expect(screen.getByText('C2–C5')).toBeInTheDocument()

    // Reset all settings back to defaults
    fireEvent.click(screen.getByRole('button', { name: /reset all settings/i }))
    expect(useMusicStore.getState().tonic).toBe('C')
    expect(toPianoRangeConfig(usePianoStore.getState())).toEqual({ startOctave: 3, endOctave: 6 })
    expect(useSettingsStore.getState().labelDisplayMode).toBe('both')
    expect(useKeyboardStore.getState().mapping.KeyA).toBe(60)

    // Apply the saved preset and verify all 4 stores update consistently
    fireEvent.click(screen.getByRole('button', { name: 'Apply preset Choir Practice — G Major' }))
    expect(useMusicStore.getState().tonic).toBe('G')
    expect(useMusicStore.getState().referenceDoMidi).toBe(67)
    expect(toPianoRangeConfig(usePianoStore.getState())).toEqual({ startOctave: 2, endOctave: 5 })
    expect(useSettingsStore.getState().labelDisplayMode).toBe('solfege')
    expect(useKeyboardStore.getState().mapping.KeyZ).toBe(60)
  })

  it('renames and deletes a saved preset', () => {
    render(<PracticePresetList />)

    fireEvent.click(screen.getByRole('button', { name: /save current settings/i }))
    fireEvent.change(screen.getByLabelText('Preset name'), { target: { value: 'Warm-up' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save preset' }))

    // Rename
    fireEvent.click(screen.getByRole('button', { name: 'Rename preset Warm-up' }))
    fireEvent.change(screen.getByLabelText('Preset name'), {
      target: { value: 'Vocal Warm-up — C Major' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.getByText('Vocal Warm-up — C Major')).toBeInTheDocument()

    // Delete with confirmation
    fireEvent.click(screen.getByRole('button', { name: 'Delete preset Vocal Warm-up — C Major' }))
    expect(screen.getByRole('alertdialog', { name: 'Delete practice preset' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(screen.queryByText('Vocal Warm-up — C Major')).not.toBeInTheDocument()
    expect(usePracticePresetStore.getState().presets).toHaveLength(0)
  })
})
