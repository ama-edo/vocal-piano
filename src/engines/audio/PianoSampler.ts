import type { SamplerDriver } from './audioTypes'

type ToneModule = typeof import('tone')

/**
 * Salamander Grand Piano samples (CC BY 3.0) stored locally in
 * public/audio/piano. Sampled every minor third from A0 to C8; Tone.Sampler
 * pitch-shifts the nearest sample for notes in between.
 */
export const PIANO_SAMPLE_BASE_URL = `${import.meta.env.BASE_URL}audio/piano/`

const SAMPLE_PITCHES = ['C', 'D#', 'F#', 'A'] as const

function buildSampleUrls(): Record<string, string> {
  const urls: Record<string, string> = { A0: 'A0.mp3' }
  for (let octave = 1; octave <= 7; octave += 1) {
    for (const pitch of SAMPLE_PITCHES) {
      urls[`${pitch}${octave}`] = `${pitch.replace('#', 's')}${octave}.mp3`
    }
  }
  urls.C8 = 'C8.mp3'
  return urls
}

export const PIANO_SAMPLE_URLS: Readonly<Record<string, string>> = buildSampleUrls()

/** Release tail (seconds) applied after a key is let go. */
const RELEASE_SECONDS = 1.2

let toneModule: ToneModule | null = null
let tonePromise: Promise<ToneModule> | null = null

/**
 * Loads Tone.js lazily so it is code-split from the main bundle and never
 * touches Web Audio before the user interacts. Call early to warm the cache.
 */
export function preloadAudioLibrary(): Promise<ToneModule> {
  if (!tonePromise) {
    tonePromise = import('tone').then((module) => {
      toneModule = module
      return module
    })
    tonePromise.catch(() => {
      tonePromise = null
    })
  }
  return tonePromise
}

/**
 * Resumes the AudioContext. When Tone.js is already preloaded, `Tone.start()`
 * runs synchronously inside the user-gesture call stack (required by Safari).
 */
export function startToneContext(): Promise<void> {
  if (toneModule) return toneModule.start()
  return preloadAudioLibrary().then((Tone) => Tone.start())
}

export async function createPianoSampler(): Promise<SamplerDriver> {
  const Tone = await preloadAudioLibrary()

  let resolveLoad!: () => void
  let rejectLoad!: (error: Error) => void
  const loaded = new Promise<void>((resolve, reject) => {
    resolveLoad = resolve
    rejectLoad = reject
  })

  const sampler = new Tone.Sampler({
    urls: { ...PIANO_SAMPLE_URLS },
    baseUrl: PIANO_SAMPLE_BASE_URL,
    release: RELEASE_SECONDS,
    onload: () => resolveLoad(),
    onerror: (error) => rejectLoad(error),
  }).toDestination()

  return {
    load: () => loaded,
    // Tone.immediate() bypasses the scheduler look-ahead for minimal latency.
    triggerAttack: (note, velocity) => {
      sampler.triggerAttack(note, Tone.immediate(), velocity)
    },
    triggerRelease: (note) => {
      sampler.triggerRelease(note, Tone.immediate())
    },
    releaseAll: () => {
      sampler.releaseAll(Tone.immediate())
    },
    setVolume: (decibels) => {
      sampler.volume.value = decibels
    },
    dispose: () => {
      sampler.dispose()
    },
  }
}
