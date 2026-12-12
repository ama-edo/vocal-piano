import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS } from '../services/settingsStorage'
import { useSongStore } from './useSongStore'

describe('useSongStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useSongStore.getState().setSongs([])
    useSongStore.getState().selectSong(null)
  })

  it('creates an SATB song, parses notation, and persists to localStorage', () => {
    const song = useSongStore.getState().createSong({ title: 'Hymn 1' })
    expect(song.parts.map((p) => p.name)).toEqual(['soprano', 'alto', 'tenor', 'bass'])

    const sopranoId = song.parts[0].id
    const parsed = useSongStore.getState().updatePartNotation(song.id, sopranoId, '1 3 5')
    expect(parsed?.valid).toBe(true)

    const updated = useSongStore.getState().songs[0]
    expect(updated.parts[0].notes.map((n) => n.midi)).toEqual([60, 64, 67])

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.songs)!)
    expect(saved.data).toHaveLength(1)
    expect(saved.data[0].title).toBe('Hymn 1')
  })

  it('reparses SATB notes automatically when song tonic or part octave changes', () => {
    const song = useSongStore.getState().createSong({ title: 'Transposable' })
    const soprano = song.parts[0]
    const bass = song.parts[3]

    useSongStore.getState().updatePartNotation(song.id, soprano.id, '1')
    useSongStore.getState().updatePartNotation(song.id, bass.id, '1')

    // Default C4 (soprano offset 0 -> 60, bass offset -1 -> 48)
    expect(useSongStore.getState().songs[0].parts[0].notes[0].midi).toBe(60)
    expect(useSongStore.getState().songs[0].parts[3].notes[0].midi).toBe(48)

    // Change song key to G Major (referenceDo snaps to G4 = 67)
    useSongStore.getState().updateSongMetadata(song.id, {
      keyConfig: { ...song.keyConfig, tonic: 'G', referenceDoMidi: 67 },
    })
    expect(useSongStore.getState().songs[0].parts[0].notes[0].midi).toBe(67)
    expect(useSongStore.getState().songs[0].parts[3].notes[0].midi).toBe(55)

    // Shift bass octave offset to -2 (G2 = 43); soprano stays G4 = 67
    useSongStore.getState().setPartOctaveOffset(song.id, bass.id, -2)
    expect(useSongStore.getState().songs[0].parts[0].notes[0].midi).toBe(67)
    expect(useSongStore.getState().songs[0].parts[3].notes[0].midi).toBe(43)
  })

  it('supports mute/enable, volume, solo toggle, and deletion', () => {
    const song = useSongStore.getState().createSong({ title: 'Choir' })
    const altoId = song.parts[1].id

    useSongStore.getState().togglePartEnabled(song.id, altoId)
    expect(useSongStore.getState().songs[0].parts[1].enabled).toBe(false)

    useSongStore.getState().setPartVolume(song.id, altoId, 0.4)
    expect(useSongStore.getState().songs[0].parts[1].volume).toBe(0.4)

    useSongStore.getState().setSoloPart(altoId)
    expect(useSongStore.getState().soloPartId).toBe(altoId)
    useSongStore.getState().setSoloPart(altoId)
    expect(useSongStore.getState().soloPartId).toBeNull()

    useSongStore.getState().deleteSong(song.id)
    expect(useSongStore.getState().songs).toHaveLength(0)
    expect(useSongStore.getState().activeSongId).toBeNull()
  })
})
