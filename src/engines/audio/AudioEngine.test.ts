import { describe, expect, it, vi } from 'vitest'
import { FakeSamplerDriver } from '../../test/fakeSampler'
import { AudioEngine, volumeToDecibels } from './AudioEngine'
import type { AudioState } from './audioTypes'

function createEngine(sampler = new FakeSamplerDriver()) {
  const startContext = vi.fn(() => Promise.resolve())
  const createSampler = vi.fn(() => Promise.resolve(sampler))
  const engine = new AudioEngine({ startContext, createSampler })
  return { engine, sampler, startContext, createSampler }
}

describe('AudioEngine', () => {
  it('initializes: starts the context, loads the sampler and reports states', async () => {
    const { engine, sampler, startContext, createSampler } = createEngine()
    const states: AudioState['status'][] = []
    engine.subscribe((state) => states.push(state.status))

    expect(engine.getState().status).toBe('idle')
    await engine.initialize()

    expect(startContext).toHaveBeenCalledOnce()
    expect(createSampler).toHaveBeenCalledOnce()
    expect(sampler.callsOf('load')).toHaveLength(1)
    expect(states).toEqual(['loading', 'ready'])
    expect(engine.isReady()).toBe(true)
  })

  it('shares one load between concurrent initialize calls', async () => {
    const { engine, createSampler } = createEngine()
    await Promise.all([engine.initialize(), engine.initialize(), engine.initialize()])
    await engine.initialize()
    expect(createSampler).toHaveBeenCalledOnce()
  })

  it('ignores playback before the sampler is ready', () => {
    const { engine, sampler } = createEngine()
    expect(engine.playNote('C4')).toBe(false)
    expect(sampler.callsOf('triggerAttack')).toHaveLength(0)
  })

  it('plays and releases a note', async () => {
    const { engine, sampler } = createEngine()
    await engine.initialize()

    expect(engine.playNote('C4', 0.5)).toBe(true)
    expect(sampler.callsOf('triggerAttack')).toEqual([['C4', 0.5]])
    expect(engine.getActiveNotes()).toEqual(['C4'])

    expect(engine.releaseNote('C4')).toBe(true)
    expect(sampler.callsOf('triggerRelease')).toEqual([['C4']])
    expect(engine.getActiveNotes()).toEqual([])
  })

  it('does not retrigger a note that is already playing', async () => {
    const { engine, sampler } = createEngine()
    await engine.initialize()
    engine.playNote('E4')
    expect(engine.playNote('E4')).toBe(false)
    expect(sampler.callsOf('triggerAttack')).toHaveLength(1)
  })

  it('ignores releases of notes that are not playing', async () => {
    const { engine, sampler } = createEngine()
    await engine.initialize()
    expect(engine.releaseNote('G4')).toBe(false)
    expect(sampler.callsOf('triggerRelease')).toHaveLength(0)
  })

  it('plays multiple notes simultaneously (polyphony)', async () => {
    const { engine, sampler } = createEngine()
    await engine.initialize()
    engine.playNote('C4')
    engine.playNote('E4')
    engine.playNote('G4')
    expect(engine.getActiveNotes().sort()).toEqual(['C4', 'E4', 'G4'])
    expect(sampler.callsOf('triggerAttack').map(([note]) => note)).toEqual(['C4', 'E4', 'G4'])

    engine.releaseNote('E4')
    expect(engine.getActiveNotes().sort()).toEqual(['C4', 'G4'])
  })

  it('releases all notes', async () => {
    const { engine, sampler } = createEngine()
    await engine.initialize()
    engine.playNote('C4')
    engine.playNote('D4')
    engine.releaseAll()
    expect(engine.getActiveNotes()).toEqual([])
    expect(sampler.callsOf('releaseAll')).toHaveLength(1)
  })

  it('applies volume in decibels, including volume set before loading', async () => {
    const { engine, sampler } = createEngine()
    engine.setVolume(0.5)
    await engine.initialize()
    expect(sampler.volumeDb).toBeCloseTo(volumeToDecibels(0.5))

    engine.setVolume(0)
    expect(sampler.volumeDb).toBe(-Infinity)
    engine.setVolume(2)
    expect(engine.getVolume()).toBe(1)
    expect(sampler.volumeDb).toBe(0)
  })

  it('reports load errors and allows retrying', async () => {
    const failing = new FakeSamplerDriver(Promise.reject(new Error('404 C4.mp3')))
    const working = new FakeSamplerDriver()
    const createSampler = vi
      .fn<() => Promise<FakeSamplerDriver>>()
      .mockResolvedValueOnce(failing)
      .mockResolvedValueOnce(working)
    const engine = new AudioEngine({ startContext: () => Promise.resolve(), createSampler })

    await engine.initialize()
    expect(engine.getState()).toEqual({ status: 'error', error: '404 C4.mp3' })
    expect(failing.disposed).toBe(true)
    expect(engine.playNote('C4')).toBe(false)

    await engine.initialize()
    expect(engine.getState().status).toBe('ready')
    expect(engine.playNote('C4')).toBe(true)
  })

  it('reports an error when the audio context cannot start', async () => {
    const engine = new AudioEngine({
      startContext: () => Promise.reject(new Error('NotAllowedError')),
      createSampler: () => Promise.resolve(new FakeSamplerDriver()),
    })
    await engine.initialize()
    expect(engine.getState()).toEqual({ status: 'error', error: 'NotAllowedError' })
  })

  it('disposes resources and discards in-flight loads', async () => {
    let finishLoad!: () => void
    const pending = new FakeSamplerDriver(new Promise<void>((resolve) => (finishLoad = resolve)))
    const { engine } = createEngine(pending)

    const init = engine.initialize()
    engine.dispose()
    finishLoad()
    await init

    expect(engine.getState().status).toBe('idle')
    expect(pending.disposed).toBe(true)
    expect(engine.isReady()).toBe(false)
  })

  it('maps linear volume to decibels', () => {
    expect(volumeToDecibels(1)).toBe(0)
    expect(volumeToDecibels(0.5)).toBeCloseTo(-6.02, 2)
    expect(volumeToDecibels(0)).toBe(-Infinity)
    expect(volumeToDecibels(-1)).toBe(-Infinity)
  })
})
