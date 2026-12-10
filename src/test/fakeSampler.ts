import type { SamplerDriver } from '../engines/audio/audioTypes'

/** Records every call made by the AudioEngine instead of producing sound. */
export class FakeSamplerDriver implements SamplerDriver {
  readonly calls: Array<{ method: string; args: unknown[] }> = []
  volumeDb: number | null = null
  disposed = false
  private loadResult: Promise<void>

  constructor(loadResult: Promise<void> = Promise.resolve()) {
    this.loadResult = loadResult
  }

  load(): Promise<void> {
    this.calls.push({ method: 'load', args: [] })
    return this.loadResult
  }

  triggerAttack(note: string, velocity: number): void {
    this.calls.push({ method: 'triggerAttack', args: [note, velocity] })
  }

  triggerRelease(note: string): void {
    this.calls.push({ method: 'triggerRelease', args: [note] })
  }

  releaseAll(): void {
    this.calls.push({ method: 'releaseAll', args: [] })
  }

  setVolume(decibels: number): void {
    this.volumeDb = decibels
    this.calls.push({ method: 'setVolume', args: [decibels] })
  }

  dispose(): void {
    this.disposed = true
    this.calls.push({ method: 'dispose', args: [] })
  }

  callsOf(method: string): unknown[][] {
    return this.calls.filter((call) => call.method === method).map((call) => call.args)
  }
}

/** Every fake sampler created by the mocked PianoSampler module (see setup.ts). */
export const createdFakeSamplers: FakeSamplerDriver[] = []

export function latestFakeSampler(): FakeSamplerDriver {
  const sampler = createdFakeSamplers.at(-1)
  if (!sampler) throw new Error('No fake sampler has been created yet')
  return sampler
}
