import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { recordingPlaybackEngine, vocalPitchEngine } from '../../runtime/pianoRuntime'
import { useRecordingStore } from '../../stores/useRecordingStore'
import { RecordingLibrary } from './RecordingLibrary'

describe('RecordingLibrary & VocalPracticeMode', () => {
  beforeEach(() => {
    localStorage.clear()
    recordingPlaybackEngine.stop()
    vocalPitchEngine.stop()
    useRecordingStore.getState().setRecordings([])
    useRecordingStore.getState().selectRecording(null)
  })

  afterEach(() => {
    recordingPlaybackEngine.stop()
    vocalPitchEngine.stop()
  })

  it('lists, renames, opens vocal practice mode with target sequence, and deletes recordings', () => {
    const saved = useRecordingStore.getState().saveRecording('Piano Take 1', 1000, [
      { id: 'e1', midi: 60, startTimeMs: 0, durationMs: 500, velocity: 0.8 },
      { id: 'e2', midi: 67, startTimeMs: 0, durationMs: 500, velocity: 0.8 },
    ])!
    useRecordingStore.getState().selectRecording(null)

    render(<RecordingLibrary />)
    expect(screen.getByRole('heading', { name: 'Piano Take 1' })).toBeInTheDocument()

    // Rename
    fireEvent.click(screen.getByRole('button', { name: 'Rename recording Piano Take 1' }))
    fireEvent.change(screen.getByLabelText('Rename recording'), {
      target: { value: 'Sunday Accompaniment' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('heading', { name: 'Sunday Accompaniment' })).toBeInTheDocument()

    // Open Vocal Practice Mode
    fireEvent.click(screen.getByRole('button', { name: 'Practice recording Sunday Accompaniment' }))
    expect(screen.getByTestId('vocal-practice-mode')).toBeInTheDocument()
    expect(screen.getByTestId('polyphonic-notice')).toBeInTheDocument()
    // Default Top melody target is G4 (MIDI 67)
    expect(screen.getByTestId('target-note-name')).toHaveTextContent('G4')
    expect(screen.getByTestId('target-note-midi')).toHaveTextContent('MIDI 67')

    // Switch target to Lowest line -> C4 (MIDI 60)
    fireEvent.click(screen.getByRole('radio', { name: 'Lowest line' }))
    expect(screen.getByTestId('target-note-name')).toHaveTextContent('C4')

    // Transpose +2 semitones non-destructively -> D4 (MIDI 62), original recording unchanged
    fireEvent.change(screen.getByLabelText('Transpose semitones'), { target: { value: '2' } })
    expect(screen.getByTestId('target-note-name')).toHaveTextContent('D4')
    expect(useRecordingStore.getState().recordings.find((r) => r.id === saved.id)?.events[0].midi).toBe(60)

    // Back to list and delete
    fireEvent.click(screen.getByRole('button', { name: /back to recordings/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete recording Sunday Accompaniment' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(useRecordingStore.getState().recordings).toHaveLength(0)
  })
})
