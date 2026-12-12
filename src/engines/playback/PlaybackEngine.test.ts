import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSong, createVoicePart } from '../song/SongEngine'
import { PlaybackEngine, type PlaybackOutputPort } from './PlaybackEngine'

function createFakeOutput() {
  const noteOn = vi.fn()
  const noteOff = vi.fn()
  const ensureAudioReady = vi.fn(() => Promise.resolve(true))
  const port: PlaybackOutputPort = { ensureAudioReady, noteOn, noteOff }
  return { port, noteOn, noteOff, ensureAudioReady }
}

function createSampleSong() {
  const soprano = createVoicePart('soprano', {
    id: 'p-s',
    volume: 1.0,
    notes: [
      { id: 's1', startBeat: 0, durationBeats: 1, isRest: false, midi: 60 },
      { id: 's2', startBeat: 1, durationBeats: 1, isRest: false, midi: 64 },
      { id: 's3', startBeat: 2, durationBeats: 1, isRest: false, midi: 67 },
    ],
  })
  const bass = createVoicePart('bass', {
    id: 'p-b',
    volume: 0.5,
    notes: [
      { id: 'b1', startBeat: 0, durationBeats: 2, isRest: false, midi: 48 },
    ],
  })
  return createSong({
    title: 'Playback Test',
    tempoBpm: 60, // 1 beat = 1000 ms for easy timing assertions
    parts: [soprano, bass],
  })
}

describe('PlaybackEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('plays combined SATB notes in correct sequence and timing and stops at the end', async () => {
    const { port, noteOn, noteOff } = createFakeOutput()
    const engine = new PlaybackEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.load(createSampleSong())
    await engine.play()

    // Beat 0: Bass (48) and Soprano (60) start simultaneously
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([48, 60])
    expect(engine.getSnapshot().status).toBe('playing')

    // Advance 1s -> beat 1: Soprano 60 releases, Soprano 64 starts; Bass 48 still holding
    vi.advanceTimersByTime(1000)
    expect(noteOff.mock.calls.map(([midi]) => midi)).toEqual([60])
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([48, 60, 64])

    // Advance 1s -> beat 2: Bass 48 & Soprano 64 release, Soprano 67 starts
    vi.advanceTimersByTime(1000)
    expect(noteOff.mock.calls.map(([midi]) => midi).sort()).toEqual([48, 60, 64])
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([48, 60, 64, 67])

    // Advance 1s -> beat 3: Soprano 67 releases and playback stops automatically
    vi.advanceTimersByTime(1000)
    expect(engine.getSnapshot().status).toBe('stopped')
    expect(engine.getSnapshot().currentBeat).toBe(0)
    expect(engine.getSnapshot().activeEvents).toHaveLength(0)

    engine.dispose()
  })

  it('pauses cleanly without stuck notes and resumes from the paused beat', async () => {
    const { port, noteOn, noteOff } = createFakeOutput()
    const engine = new PlaybackEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.load(createSampleSong(), { soloPartId: 'p-s' })
    await engine.play()
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([60])

    vi.advanceTimersByTime(500) // beat 0.5
    engine.pause()
    expect(engine.getSnapshot().status).toBe('paused')
    expect(engine.getSnapshot().currentBeat).toBeCloseTo(0.5, 1)
    expect(noteOff.mock.calls.map(([midi]) => midi)).toEqual([60])

    // While paused, advancing time does not trigger more notes
    vi.advanceTimersByTime(2000)
    expect(noteOn).toHaveBeenCalledTimes(1)

    // Resume continues to beat 1 (MIDI 64) after 500ms
    await engine.resume()
    vi.advanceTimersByTime(500)
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([60, 64])

    engine.dispose()
  })

  it('stop releases all sounding notes and resets position to 0', async () => {
    const { port, noteOff } = createFakeOutput()
    const engine = new PlaybackEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.load(createSampleSong())
    await engine.play()
    vi.advanceTimersByTime(400)
    engine.stop()

    expect(engine.getSnapshot().status).toBe('stopped')
    expect(engine.getSnapshot().currentBeat).toBe(0)
    expect(noteOff.mock.calls.map(([midi]) => midi).sort()).toEqual([48, 60])

    engine.dispose()
  })

  it('supports solo track playback, seek, and speed multiplier', async () => {
    const { port, noteOn } = createFakeOutput()
    const engine = new PlaybackEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.load(createSampleSong(), { soloPartId: 'p-s', speedMultiplier: 1.5 })
    expect(engine.getSnapshot().effectiveBpm).toBe(90)

    // Seek directly to beat 2 -> plays MIDI 67 only
    engine.seek(2)
    await engine.play()
    expect(noteOn.mock.calls.map(([midi]) => midi)).toEqual([67])

    engine.dispose()
  })
})
