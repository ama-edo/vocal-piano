import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { VocalPitchEngine, type MicrophoneAudioSource } from './VocalPitchEngine'

function createSyntheticSource(frequency: number, sampleRate = 44100) {
  const dispose = vi.fn()
  const source: MicrophoneAudioSource = {
    sampleRate,
    readTimeDomainData: (target) => {
      for (let i = 0; i < target.length; i += 1) {
        target[i] = 0.5 * Math.sin((2 * Math.PI * frequency * i) / sampleRate)
      }
    },
    dispose,
  }
  return { source, dispose }
}

describe('VocalPitchEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts listening, detects pitch, and releases mic resources on stop', async () => {
    const { source, dispose } = createSyntheticSource(440)
    const engine = new VocalPitchEngine({
      createSource: () => Promise.resolve(source),
      pollIntervalMs: 50,
    })

    expect(engine.getSnapshot().status).toBe('idle')
    await engine.start()

    const snap = engine.getSnapshot()
    expect(snap.status).toBe('listening')
    expect(snap.result?.midi).toBe(69)
    expect(snap.result?.noteName).toBe('A4')
    expect(snap.rms).toBeGreaterThan(0.3)

    engine.stop()
    expect(dispose).toHaveBeenCalledOnce()
    expect(engine.getSnapshot().status).toBe('idle')
    expect(engine.getSnapshot().result).toBeNull()
  })

  it('reports denied status when microphone permission is refused', async () => {
    const err = new Error('Permission denied')
    err.name = 'NotAllowedError'
    const engine = new VocalPitchEngine({
      createSource: () => Promise.reject(err),
    })

    await engine.start()
    expect(engine.getSnapshot().status).toBe('denied')
    expect(engine.getSnapshot().error).toMatch(/permission denied/i)
  })

  it('reports unsupported status when browser lacks getUserMedia', async () => {
    const err = new Error('Not supported')
    err.name = 'NotSupportedError'
    const engine = new VocalPitchEngine({
      createSource: () => Promise.reject(err),
    })

    await engine.start()
    expect(engine.getSnapshot().status).toBe('unsupported')
  })

  it('disposes source immediately if stop() is called while permission request is pending', async () => {
    const { source, dispose } = createSyntheticSource(440)
    let resolveSource!: (s: MicrophoneAudioSource) => void
    const engine = new VocalPitchEngine({
      createSource: () => new Promise((resolve) => (resolveSource = resolve)),
    })

    const startPromise = engine.start()
    expect(engine.getSnapshot().status).toBe('requesting')
    engine.stop()
    resolveSource(source)
    await startPromise

    expect(dispose).toHaveBeenCalledOnce()
    expect(engine.getSnapshot().status).toBe('idle')
  })
})
