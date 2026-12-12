import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS } from './settingsStorage'
import {
  loadRecordings,
  sanitizePianoRecording,
  sanitizePianoRecordings,
  saveRecordings,
} from './recordingStorage'

describe('recordingStorage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('saves and loads versioned MIDI recordings', () => {
    const rec = sanitizePianoRecording({
      id: 'rec-1',
      name: 'Warmup Accompaniment',
      durationMs: 1200,
      events: [{ id: 'e1', midi: 60, startTimeMs: 0, durationMs: 600, velocity: 0.8 }],
    })!

    expect(saveRecordings([rec])).toBe(true)
    expect(loadRecordings()).toEqual([rec])
  })

  it('sanitizes malformed events and falls back safely on corrupt JSON', () => {
    localStorage.setItem(STORAGE_KEYS.recordings, '{bad-json')
    expect(loadRecordings()).toEqual([])

    const cleaned = sanitizePianoRecordings([
      {
        id: 'rec-2',
        name: '  Choir Piano  ',
        durationMs: 500,
        events: [
          { id: 'ok', midi: 64, startTimeMs: 100, durationMs: 400, velocity: 0.9 },
          { id: 'bad-midi', midi: 200, startTimeMs: 0, durationMs: 200, velocity: 0.8 },
          { id: 'bad-dur', midi: 60, startTimeMs: 0, durationMs: 0, velocity: 0.8 },
        ],
      },
      { id: '', name: 'No ID', events: [] },
      null,
    ])
    expect(cleaned).toHaveLength(1)
    expect(cleaned[0].name).toBe('Choir Piano')
    expect(cleaned[0].events.map((e) => e.id)).toEqual(['ok'])
  })
})
