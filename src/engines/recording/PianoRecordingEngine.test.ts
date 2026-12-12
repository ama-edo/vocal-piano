import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PianoRecordingEngine } from './PianoRecordingEngine'

function createEngine() {
  return new PianoRecordingEngine({
    now: () => Date.now(),
    setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
    clearInterval: (id) => globalThis.clearInterval(id),
  })
}

describe('PianoRecordingEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('captures pointer and keyboard notes, chords, and overlapping same-pitch presses', () => {
    const engine = createEngine()
    engine.start()

    // Simultaneous chord from keyboard (C4) and pointer (E4)
    engine.handleNoteEvent({ type: 'note-on', midi: 60, source: 'keyboard:KeyA', velocity: 0.8 })
    engine.handleNoteEvent({ type: 'note-on', midi: 64, source: 'pointer:1', velocity: 0.7 })

    vi.advanceTimersByTime(200)
    // Overlapping press of same pitch C4 from a second source (pointer:2)
    engine.handleNoteEvent({ type: 'note-on', midi: 60, source: 'pointer:2', velocity: 0.9 })

    vi.advanceTimersByTime(300)
    // Release keyboard:KeyA (500ms duration) — pointer:2 C4 stays open
    engine.handleNoteEvent({ type: 'note-off', midi: 60, source: 'keyboard:KeyA', velocity: 0 })
    engine.handleNoteEvent({ type: 'note-off', midi: 64, source: 'pointer:1', velocity: 0 })

    vi.advanceTimersByTime(250)
    engine.handleNoteEvent({ type: 'note-off', midi: 60, source: 'pointer:2', velocity: 0 })

    const result = engine.stop()
    expect(result.durationMs).toBe(750)
    expect(result.events).toHaveLength(3)
    expect(result.events[0]).toMatchObject({ midi: 60, startTimeMs: 0, durationMs: 500, velocity: 0.8 })
    expect(result.events[1]).toMatchObject({ midi: 64, startTimeMs: 0, durationMs: 500, velocity: 0.7 })
    expect(result.events[2]).toMatchObject({ midi: 60, startTimeMs: 200, durationMs: 550, velocity: 0.9 })
  })

  it('ignores non-user sources (playback, recording, ear training, vocal target)', () => {
    const engine = createEngine()
    engine.start()

    engine.handleNoteEvent({ type: 'note-on', midi: 60, source: 'playback:p1:n1', velocity: 0.8 })
    engine.handleNoteEvent({ type: 'note-on', midi: 64, source: 'recording:ev-1', velocity: 0.8 })
    engine.handleNoteEvent({ type: 'note-on', midi: 67, source: 'training:interval', velocity: 0.8 })
    engine.handleNoteEvent({ type: 'note-on', midi: 72, source: 'vocal:target', velocity: 0.8 })

    vi.advanceTimersByTime(500)
    const result = engine.stop()
    expect(result.events).toHaveLength(0)
  })

  it('finalizes held notes cleanly on pause, resume, stop, and window blur', () => {
    const engine = createEngine()
    engine.start()

    engine.handleNoteEvent({ type: 'note-on', midi: 60, source: 'keyboard:KeyA', velocity: 0.8 })
    vi.advanceTimersByTime(300)
    // Pause finalizes C4 at 300ms
    engine.pause()
    expect(engine.getSnapshot().status).toBe('paused')
    expect(engine.getSnapshot().activeNoteCount).toBe(0)

    // Elapsed time does not advance while paused
    vi.advanceTimersByTime(1000)
    engine.resume()

    engine.handleNoteEvent({ type: 'note-on', midi: 67, source: 'keyboard:KeyG', velocity: 0.8 })
    vi.advanceTimersByTime(200)
    // Window blur finalizes G4 at 500ms (200ms duration)
    engine.handleWindowBlur()
    expect(engine.getSnapshot().activeNoteCount).toBe(0)

    const result = engine.stop()
    expect(result.events.map((e) => ({ midi: e.midi, start: e.startTimeMs, dur: e.durationMs }))).toEqual([
      { midi: 60, start: 0, dur: 300 },
      { midi: 67, start: 300, dur: 200 },
    ])
  })
})
