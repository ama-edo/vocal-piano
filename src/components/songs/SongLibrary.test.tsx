import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useSongStore } from '../../stores/useSongStore'
import { SongLibrary } from './SongLibrary'

describe('SongLibrary & SATBTrackEditor', () => {
  beforeEach(() => {
    localStorage.clear()
    useSongStore.getState().setSongs([])
    useSongStore.getState().selectSong(null)
  })

  it('creates a song, edits independent SATB melodies, validates notation, and deletes', () => {
    render(<SongLibrary />)

    // Create song (blank title rejected first)
    fireEvent.click(screen.getByRole('button', { name: /new song/i }))
    fireEvent.click(screen.getByRole('button', { name: 'Create song' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/required/i)

    fireEvent.change(screen.getByLabelText('New song title'), {
      target: { value: 'Amazing Grace' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create song' }))

    // Editing Soprano by default
    expect(screen.getByTestId('active-voice-label')).toHaveTextContent('Editing: Soprano')
    const notationBox = screen.getByLabelText('Number notation')
    fireEvent.change(notationBox, { target: { value: '1 2 3 4 |' } })
    expect(screen.getByTestId('notation-summary')).toHaveTextContent('4 notes · 4 beats · 1 bars')

    // Invalid notation surfaces error alert
    fireEvent.change(notationBox, { target: { value: '1 8 3' } })
    expect(screen.getByTestId('notation-errors')).toHaveTextContent(/Invalid notation token "8"/)

    // Restore valid soprano notation, then switch to Bass
    fireEvent.change(notationBox, { target: { value: '1 2 3 4 |' } })
    fireEvent.click(screen.getByRole('tab', { name: /bass/i }))
    expect(screen.getByTestId('active-voice-label')).toHaveTextContent('Editing: Bass')
    fireEvent.change(screen.getByLabelText('Number notation'), { target: { value: '1 - 5 - |' } })

    // Mute Alto and Solo Bass
    fireEvent.click(screen.getByRole('button', { name: 'Mute Alto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Solo Bass' }))
    expect(useSongStore.getState().songs[0].parts[1].enabled).toBe(false)
    expect(useSongStore.getState().soloPartId).toBe(useSongStore.getState().songs[0].parts[3].id)

    // Back to library and delete song
    fireEvent.click(screen.getByRole('button', { name: /back to song library/i }))
    expect(screen.getByRole('heading', { name: 'Amazing Grace' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete song Amazing Grace' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.queryByRole('heading', { name: 'Amazing Grace' })).not.toBeInTheDocument()
  })
})
