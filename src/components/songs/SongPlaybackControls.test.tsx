import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSong, createVoicePart } from '../../engines/song/SongEngine'
import { audioEngine, pianoController, playbackEngine } from '../../runtime/pianoRuntime'
import { useSongStore } from '../../stores/useSongStore'
import { SongPlaybackControls } from './SongPlaybackControls'

describe('SongPlaybackControls', () => {
  beforeEach(() => {
    playbackEngine.stop()
    useSongStore.getState().setSoloPart(null)
  })

  afterEach(() => {
    playbackEngine.stop()
    pianoController.releaseAll()
    audioEngine.dispose()
  })

  it('plays, pauses, resumes, and stops a song with visual note feedback', async () => {
    const song = createSong({
      title: 'Test Melody',
      tempoBpm: 60,
      parts: [
        createVoicePart('soprano', {
          id: 'p-s',
          notes: [
            { id: 'n1', startBeat: 0, durationBeats: 2, isRest: false, midi: 60 },
            { id: 'n2', startBeat: 2, durationBeats: 2, isRest: false, midi: 64 },
          ],
        }),
      ],
    })

    render(<SongPlaybackControls song={song} />)
    expect(screen.getByTestId('playback-mode')).toHaveTextContent('Combined SATB')
    expect(screen.getByTestId('effective-bpm')).toHaveTextContent('60 BPM')

    // Start playback
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Play song' }))
    })

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Pause playback' })).toBeInTheDocument(),
    )
    expect(screen.getByTestId('now-playing-notes')).toHaveTextContent('C4 (Do)')

    // Change speed to 1.5x -> 90 BPM
    fireEvent.change(screen.getByLabelText('Playback speed'), { target: { value: '1.5' } })
    expect(screen.getByTestId('effective-bpm')).toHaveTextContent('90 BPM')

    // Pause -> Resume -> Stop
    fireEvent.click(screen.getByRole('button', { name: 'Pause playback' }))
    expect(screen.getByRole('button', { name: 'Resume playback' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Stop playback' }))
    expect(screen.getByRole('button', { name: 'Play song' })).toBeInTheDocument()
    expect(screen.getByTestId('now-playing-notes')).toHaveTextContent('—')
  })
})
