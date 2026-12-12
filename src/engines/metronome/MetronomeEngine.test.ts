import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MetronomeEngine, type MetronomeAudioPort } from './MetronomeEngine'

function createFakeAudio() {
  const ensureReady = vi.fn(() => Promise.resolve(true))
  const playClick = vi.fn()
  const port: MetronomeAudioPort = { ensureReady, playClick }
  return { port, ensureReady, playClick }
}

describe('MetronomeEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('ticks at the configured BPM with beat-1 accents across measures', async () => {
    const { port, playClick } = createFakeAudio()
    const engine = new MetronomeEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    engine.setBpm(120) // 500 ms per beat
    engine.setTimeSignature({ beatsPerMeasure: 3, beatUnit: 4 })
    await engine.start()

    // Beat 1 fires immediately with accent
    expect(engine.getSnapshot().currentBeat).toBe(1)
    expect(playClick).toHaveBeenCalledTimes(1)
    expect(playClick).toHaveBeenLastCalledWith(true, 0.7)

    // Beat 2 at +500ms (non-accent)
    vi.advanceTimersByTime(500)
    expect(engine.getSnapshot().currentBeat).toBe(2)
    expect(playClick).toHaveBeenLastCalledWith(false, 0.7)

    // Beat 3 at +1000ms (non-accent)
    vi.advanceTimersByTime(500)
    expect(engine.getSnapshot().currentBeat).toBe(3)

    // Measure 2, Beat 1 at +1500ms (accent)
    vi.advanceTimersByTime(500)
    expect(engine.getSnapshot().currentBeat).toBe(1)
    expect(engine.getSnapshot().measureCount).toBe(2)
    expect(playClick).toHaveBeenLastCalledWith(true, 0.7)

    engine.stop()
    expect(engine.getSnapshot().isRunning).toBe(false)
    expect(engine.getSnapshot().currentBeat).toBe(0)
    engine.dispose()
  })

  it('runs a 1-measure count-in and resolves true on completion or false if cancelled', async () => {
    const { port, playClick } = createFakeAudio()
    const engine = new MetronomeEngine(port, {
      now: () => Date.now(),
      setInterval: (cb, ms) => globalThis.setInterval(cb, ms),
      clearInterval: (id) => globalThis.clearInterval(id),
    })

    const countInPromise = engine.runCountIn(120, { beatsPerMeasure: 4, beatUnit: 4 })
    await Promise.resolve() // flush ensureReady microtask
    expect(engine.getSnapshot().isCountingIn).toBe(true)

    // 4 beats at 500ms each -> completes at 2000ms
    vi.advanceTimersByTime(2000)
    await expect(countInPromise).resolves.toBe(true)
    expect(playClick).toHaveBeenCalledTimes(4)
    expect(engine.getSnapshot().isCountingIn).toBe(false)

    // Cancelled count-in resolves false
    const cancelled = engine.runCountIn(120, { beatsPerMeasure: 4, beatUnit: 4 })
    await Promise.resolve()
    engine.stop()
    await expect(cancelled).resolves.toBe(false)
    engine.dispose()
  })

  it('supports synchronized beat triggering and clamps BPM/volume', () => {
    const { port, playClick } = createFakeAudio()
    const engine = new MetronomeEngine(port)

    engine.setBpm(500)
    expect(engine.getSnapshot().bpm).toBe(240)
    engine.setVolume(0.5)

    engine.triggerSyncedBeat(1, { beatsPerMeasure: 4, beatUnit: 4 })
    expect(playClick).toHaveBeenLastCalledWith(true, 0.5)
    engine.triggerSyncedBeat(2)
    expect(playClick).toHaveBeenLastCalledWith(false, 0.5)

    engine.clearSyncedBeat()
    expect(engine.getSnapshot().currentBeat).toBe(0)
    engine.dispose()
  })
})
