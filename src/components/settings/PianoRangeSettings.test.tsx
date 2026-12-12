import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { toPianoRangeConfig, usePianoStore } from '../../stores/usePianoStore'
import { PianoRangeSettings } from './PianoRangeSettings'

describe('PianoRangeSettings', () => {
  beforeEach(() => {
    usePianoStore.getState().resetPianoRange()
  })

  it('displays the default C3–C6 range with reset disabled', () => {
    render(<PianoRangeSettings />)
    expect(screen.getByTestId('range-label')).toHaveTextContent('C3–C6')
    expect(screen.getByLabelText('Lowest octave')).toHaveValue('3')
    expect(screen.getByLabelText('Highest octave')).toHaveValue('6')
    expect(screen.getByRole('button', { name: 'Reset piano range' })).toBeDisabled()
  })

  it('updates lowest and highest octaves when valid', () => {
    render(<PianoRangeSettings />)
    fireEvent.change(screen.getByLabelText('Lowest octave'), { target: { value: '2' } })
    fireEvent.change(screen.getByLabelText('Highest octave'), { target: { value: '5' } })

    expect(screen.getByTestId('range-label')).toHaveTextContent('C2–C5')
    expect(toPianoRangeConfig(usePianoStore.getState())).toEqual({
      startOctave: 2,
      endOctave: 5,
    })
  })

  it('rejects invalid ranges where highest octave is not higher than lowest octave', () => {
    render(<PianoRangeSettings />)
    // Current range is C3–C6; setting highest octave to C3 (equal) or C2 (lower) must be rejected.
    fireEvent.change(screen.getByLabelText('Highest octave'), { target: { value: '3' } })
    expect(screen.getByRole('alert')).toHaveTextContent(/higher than lowest octave/i)
    expect(screen.getByTestId('range-label')).toHaveTextContent('C3–C6')

    fireEvent.change(screen.getByLabelText('Lowest octave'), { target: { value: '6' } })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(toPianoRangeConfig(usePianoStore.getState())).toEqual({
      startOctave: 3,
      endOctave: 6,
    })

    // Next valid change clears the alert.
    fireEvent.change(screen.getByLabelText('Lowest octave'), { target: { value: '4' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByTestId('range-label')).toHaveTextContent('C4–C6')
  })

  it('resets the range back to C3–C6', () => {
    render(<PianoRangeSettings />)
    fireEvent.change(screen.getByLabelText('Lowest octave'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Reset piano range' }))

    expect(screen.getByTestId('range-label')).toHaveTextContent('C3–C6')
    expect(screen.getByRole('button', { name: 'Reset piano range' })).toBeDisabled()
  })
})
