import { describe, expect, it } from 'vitest'
import {
  beatsToSeconds,
  buildTimelineEvents,
  clampTempoBpm,
  createDefaultSATBParts,
  createSong,
  createVoicePart,
  getActiveVoiceParts,
  getMeasureCount,
  getPartDurationBeats,
  getSongDurationBeats,
  getSongDurationSeconds,
  isValidTimeSignature,
  secondsToBeats,
} from './SongEngine'

describe('SongEngine factories and timing', () => {
  it('creates 4 independent SATB voice parts with appropriate default octave offsets', () => {
    const parts = createDefaultSATBParts()
    expect(parts.map((p) => p.name)).toEqual(['soprano', 'alto', 'tenor', 'bass'])
    expect(parts.map((p) => p.octaveOffset)).toEqual([0, 0, -1, -1])
    expect(new Set(parts.map((p) => p.id)).size).toBe(4)
  })

  it('creates a song with sanitized keyConfig, tempo, time signature, and SATB parts', () => {
    const song = createSong({
      title: '  Hymn in G  ',
      composer: '  Traditional  ',
      keyConfig: { tonic: 'G', referenceDoMidi: 67 },
      tempoBpm: 120,
      timeSignature: { beatsPerMeasure: 3, beatUnit: 4 },
    })

    expect(song.title).toBe('Hymn in G')
    expect(song.composer).toBe('Traditional')
    expect(song.keyConfig.tonic).toBe('G')
    expect(song.keyConfig.referenceDoMidi).toBe(67)
    expect(song.tempoBpm).toBe(120)
    expect(song.timeSignature).toEqual({ beatsPerMeasure: 3, beatUnit: 4 })
    expect(song.parts).toHaveLength(4)
  })

  it('clamps BPM and validates time signatures', () => {
    expect(clampTempoBpm(10)).toBe(30)
    expect(clampTempoBpm(500)).toBe(240)
    expect(isValidTimeSignature({ beatsPerMeasure: 4, beatUnit: 4 })).toBe(true)
    expect(isValidTimeSignature({ beatsPerMeasure: 6, beatUnit: 8 })).toBe(true)
    expect(isValidTimeSignature({ beatsPerMeasure: 0, beatUnit: 4 })).toBe(false)
    expect(isValidTimeSignature({ beatsPerMeasure: 4, beatUnit: 3 as 4 })).toBe(false)
  })

  it('converts between beats and seconds accurately', () => {
    expect(beatsToSeconds(2, 120)).toBeCloseTo(1.0)
    expect(beatsToSeconds(1, 60)).toBeCloseTo(1.0)
    expect(secondsToBeats(1.5, 120)).toBeCloseTo(3.0)
  })
})

describe('SongEngine timeline and SATB playback selection', () => {
  const soprano = createVoicePart('soprano', {
    id: 'p-s',
    volume: 1.0,
    notes: [
      { id: 'n1', startBeat: 0, durationBeats: 1, isRest: false, midi: 72, velocity: 0.8 },
      { id: 'n2', startBeat: 1, durationBeats: 1, isRest: true },
      { id: 'n3', startBeat: 2, durationBeats: 2, isRest: false, midi: 76, velocity: 0.9 },
    ],
  })

  const bass = createVoicePart('bass', {
    id: 'p-b',
    volume: 0.5,
    notes: [
      { id: 'b1', startBeat: 0, durationBeats: 4, isRest: false, midi: 48, velocity: 0.8 },
    ],
  })

  const mutedAlto = createVoicePart('alto', {
    id: 'p-a',
    enabled: false,
    notes: [
      { id: 'a1', startBeat: 0, durationBeats: 2, isRest: false, midi: 64 },
    ],
  })

  const song = createSong({
    title: 'SATB Test',
    tempoBpm: 120,
    timeSignature: { beatsPerMeasure: 4, beatUnit: 4 },
    parts: [soprano, mutedAlto, bass],
  })

  it('computes part duration, song duration, and measure count', () => {
    expect(getPartDurationBeats(soprano)).toBe(4)
    expect(getSongDurationBeats(song)).toBe(4)
    expect(getSongDurationSeconds(song)).toBeCloseTo(2.0)
    expect(getMeasureCount(song)).toBe(1)
  })

  it('builds combined SATB timeline events excluding muted parts and rests', () => {
    const events = buildTimelineEvents(song)
    expect(events).toHaveLength(3)

    // Beat 0 has both Bass (MIDI 48) and Soprano (MIDI 72) simultaneously
    expect(events[0]).toMatchObject({
      partName: 'bass',
      midi: 48,
      startBeat: 0,
      durationBeats: 4,
      startSeconds: 0,
      durationSeconds: 2,
      velocity: 0.4, // 0.8 * 0.5
    })
    expect(events[1]).toMatchObject({
      partName: 'soprano',
      midi: 72,
      startBeat: 0,
      durationBeats: 1,
      startSeconds: 0,
      durationSeconds: 0.5,
      velocity: 0.8,
    })
    expect(events[2]).toMatchObject({
      partName: 'soprano',
      midi: 76,
      startBeat: 2,
      durationBeats: 2,
      startSeconds: 1,
      durationSeconds: 1,
    })
  })

  it('supports solo part practice even when that part is disabled', () => {
    expect(getActiveVoiceParts(song, 'p-a').map((p) => p.id)).toEqual(['p-a'])
    const soloEvents = buildTimelineEvents(song, { soloPartId: 'p-a', tempoBpm: 60 })
    expect(soloEvents).toHaveLength(1)
    expect(soloEvents[0]).toMatchObject({
      partName: 'alto',
      midi: 64,
      startSeconds: 0,
      durationSeconds: 2, // 2 beats at 60 BPM = 2s
    })
  })
})
