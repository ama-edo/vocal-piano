import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { metronomeEngine } from '../../runtime/pianoRuntime'
import { MetronomeControls } from './MetronomeControls'

describe('MetronomeControls', () => {
  beforeEach(() => {
    metronomeEngine.stop()
    metronomeEngine.setBpm(100)
    metronomeEngine.setTimeSignature({ beatsPerMeasure: 4, beatUnit: 4 })
    metronomeEngine.setCountInEnabled(false)
    metronomeEngine.setSyncWithPlayback(false)
  })

  afterEach(() => {
    metronomeEngine.stop()
  })

  it('updates BPM, time signature beat dots, count-in, and sync toggles', () => {
    render(<MetronomeControls />)

    expect(screen.getByTestId('metronome-beats').children).toHaveLength(4)

    fireEvent.click(screen.getByRole('button', { name: 'Increase BPM' }))
    expect(metronomeEngine.getSnapshot().bpm).toBe(105)

    fireEvent.change(screen.getByLabelText('Metronome time signature'), {
      target: { value: '3/4' },
    })
    expect(screen.getByTestId('metronome-beats').children).toHaveLength(3)

    fireEvent.click(screen.getByLabelText('Count-in'))
    fireEvent.click(screen.getByLabelText('Sync song'))
    expect(metronomeEngine.getSnapshot().countInEnabled).toBe(true)
    expect(metronomeEngine.getSnapshot().syncWithPlayback).toBe(true)
  })
})
