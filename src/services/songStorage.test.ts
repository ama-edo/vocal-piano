import { beforeEach, describe, expect, it } from 'vitest'
import { createSong, createVoicePart } from '../engines/song/SongEngine'
import { STORAGE_KEYS } from './settingsStorage'
import { loadSongs, sanitizeSong, sanitizeSongs, saveSongs } from './songStorage'

describe('songStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves and loads songs from versioned localStorage', () => {
    const song = createSong({
      title: 'Choir Piece 1',
      keyConfig: { tonic: 'G', referenceDoMidi: 67 },
      parts: [
        createVoicePart('soprano', {
          notation: '1 2 3 4',
          notes: [{ id: 'n1', startBeat: 0, durationBeats: 1, isRest: false, midi: 67, degree: 1 }],
        }),
      ],
    })

    expect(saveSongs([song])).toBe(true)
    expect(loadSongs()).toEqual([song])
  })

  it('falls back safely when storage is empty or corrupted', () => {
    expect(loadSongs()).toEqual([])
    localStorage.setItem(STORAGE_KEYS.songs, '{corrupt-json')
    expect(loadSongs()).toEqual([])
  })

  it('sanitizes malformed notes, invalid time signatures, and drops invalid songs', () => {
    const sanitized = sanitizeSong({
      id: 'song-1',
      title: '  My Song  ',
      tempoBpm: 999,
      timeSignature: { beatsPerMeasure: -1, beatUnit: 7 },
      keyConfig: { tonic: 'INVALID' },
      parts: [
        {
          id: 'p1',
          name: 'soprano',
          notes: [
            { id: 'ok', startBeat: 0, durationBeats: 1, isRest: false, midi: 60 },
            { id: 'bad-midi', startBeat: 1, durationBeats: 1, isRest: false, midi: 999 },
            { id: 'bad-dur', startBeat: 2, durationBeats: 0, isRest: false, midi: 62 },
            { id: 'rest-ok', startBeat: 3, durationBeats: 1, isRest: true },
          ],
        },
        { id: 'p-bad', name: 'baritone', notes: [] },
      ],
    })

    expect(sanitized).not.toBeNull()
    expect(sanitized!.title).toBe('My Song')
    expect(sanitized!.tempoBpm).toBe(240)
    expect(sanitized!.timeSignature).toEqual({ beatsPerMeasure: 4, beatUnit: 4 })
    expect(sanitized!.keyConfig.tonic).toBe('C')
    expect(sanitized!.parts).toHaveLength(1)
    expect(sanitized!.parts[0].notes.map((n) => n.id)).toEqual(['ok', 'rest-ok'])
  })

  it('deduplicates songs by id and drops entries without id or title', () => {
    const valid = createSong({ title: 'Valid' })
    const cleaned = sanitizeSongs([
      valid,
      { ...valid, title: 'Duplicate' },
      { id: '', title: 'Missing ID' },
      { id: 's-2', title: '   ' },
      null,
    ])
    expect(cleaned).toHaveLength(1)
    expect(cleaned[0].title).toBe('Valid')
  })
})
