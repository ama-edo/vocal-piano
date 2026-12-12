import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlaybackOutputPort } from '../playback/PlaybackEngine'
import type { PianoRecording } from '../../types/recording'
import {
  isPolyphonicRecording,
  RecordingPlaybackEngine,
  selectTargetEventIds,
} from './RecordingPlaybackEngine'

function createFakeOutput() {
  const noteOn = vi.fn()
  const noteOff = vi.fn()
  const ensureAudioReady = vi.fn(() => Promise.resolve(true))
  const port: PlaybackOutputPort = { ensureAudioReady, noteOn, noteOff }
  return { port, noteOn, noteOff }
}

const POLY_RECORDING: PianoRecording = {
  id: 'rec-1',
  name: 'C Major Chord + Melody',
  createdAt: '2026-12-12T00:00:00.000Z',
  updatedAt: '2026-12-12T00:00:00.000Z',
  durationMs: 1000,
  events: [
    { id: 'e1', midi: 60, startTimeMs: 0, durationMs: 500, velocity: 0.8 },
    { id: 'e2', midi: 67, startTimeMs: 0, durationMs: 500, velocity: 0.8 },
    { id: 'e3', midi: 72, startTimeMs: 500, durationMs: 500, velocity: 1.0 },
  ],
}

describe('RecordingPlaybackEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('replays chords and melody with accurate timing and cleans up at stop', async () => {
    const { port, noteOn, noteOff } = createFakeOutput()
    const engine = new RecordingPlaybackEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.load(POLY_RECORDING, 'highest')
    await engine.play()

    // t=0: C4 (60) and G4 (67) start; top target is G4 (67)
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([60, 67])
    expect(engine.getSnapshot().activeTargetMidi).toBe(67)

    // t=500ms: 60 & 67 release, C5 (72) starts; target updates to 72
    vi.advanceTimersByTime(500)
    expect(noteOff.mock.calls.map(([midi]) => midi).sort()).toEqual([60, 67])
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([60, 67, 72])
    expect(engine.getSnapshot().activeTargetMidi).toBe(72)

    // t=1000ms: 72 releases and playback stops
    vi.advanceTimersByTime(500)
    expect(engine.getSnapshot().status).toBe('stopped')
    expect(noteOff.mock.calls.map(([midi]) => midi).sort()).toEqual([60, 67, 72])

    engine.dispose()
  })

  it('supports non-destructive transpose, pitch-preserving speed, volume, seek, and loop', async () => {
    const { port, noteOn, noteOff } = createFakeOutput()
    const engine = new RecordingPlaybackEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.load(POLY_RECORDING, 'lowest')
    engine.setTranspose(2) // +2 semitones: 60->62, 67->69, 72->74
    engine.setSpeed(1.5) // faster timing, same transposed pitches
    engine.setVolume(0.5)
    engine.setLoop(true)

    await engine.play()
    expect(noteOn.mock.calls.map(([midi, , vel]) => [midi, vel])).toEqual([
      [62, 0.4],
      [69, 0.4],
    ])
    // Target is lowest note (60 + 2 = 62)
    expect(engine.getSnapshot().activeTargetMidi).toBe(62)

    // Original recording was NOT mutated
    expect(POLY_RECORDING.events.map((e) => e.midi)).toEqual([60, 67, 72])

    // Seek to 500ms releases active notes and triggers 74
    engine.seek(500)
    expect(noteOff.mock.calls.map(([midi]) => midi).sort()).toEqual([62, 69])
    expect(noteOn.mock.calls.at(-1)?.[0]).toBe(74)

    // At 1.5x speed, remaining 500ms completes in ~340ms and loops back to t=0 (62, 69)
    vi.advanceTimersByTime(360)
    expect(engine.getSnapshot().status).toBe('playing')
    expect(noteOn.mock.calls.map(([midi]) => midi)).toContain(62)

    engine.stop()
    expect(engine.getSnapshot().status).toBe('stopped')
    engine.dispose()
  })

  it('detects polyphony and selects highest, lowest, or custom target sequences', () => {
    expect(isPolyphonicRecording(POLY_RECORDING.events)).toBe(true)
    expect(
      isPolyphonicRecording([
        { id: 'm1', midi: 60, startTimeMs: 0, durationMs: 200, velocity: 0.8 },
        { id: 'm2', midi: 64, startTimeMs: 250, durationMs: 200, velocity: 0.8 },
      ]),
    ).toBe(false)

    expect([...selectTargetEventIds(POLY_RECORDING.events, 'highest')]).toEqual(['e2', 'e3'])
    expect([...selectTargetEventIds(POLY_RECORDING.events, 'lowest')]).toEqual(['e1', 'e3'])
    expect([...selectTargetEventIds(POLY_RECORDING.events, 'custom', new Set(['e1']))]).toEqual(['e1'])
  })
})
