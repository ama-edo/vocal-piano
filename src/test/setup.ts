import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { createdFakeSamplers, FakeSamplerDriver } from './fakeSampler'

// jsdom has no Web Audio: replace the Tone.js-backed sampler with a recorder.
vi.mock('../engines/audio/PianoSampler', () => ({
  PIANO_SAMPLE_BASE_URL: '/audio/piano/',
  PIANO_SAMPLE_URLS: {},
  preloadAudioLibrary: () => Promise.resolve({}),
  startToneContext: () => Promise.resolve(),
  createPianoSampler: async () => {
    const sampler = new FakeSamplerDriver()
    createdFakeSamplers.push(sampler)
    return sampler
  },
}))

afterEach(() => {
  cleanup()
  createdFakeSamplers.length = 0
})
