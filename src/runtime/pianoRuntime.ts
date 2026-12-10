import { AudioEngine } from '../engines/audio/AudioEngine'
import { createPianoSampler, startToneContext } from '../engines/audio/PianoSampler'
import { PianoController } from '../engines/piano/PianoController'
import { usePianoStore } from '../stores/usePianoStore'

/**
 * Application-lifetime singletons. Created once at module load so the
 * sampler is never recreated by React renders.
 */
export const audioEngine = new AudioEngine({
  startContext: startToneContext,
  createSampler: createPianoSampler,
})

export const pianoController = new PianoController({
  audio: audioEngine,
  onActiveChange: (midi, active) => usePianoStore.getState().setNoteActive(midi, active),
})

/** Explicit initialisation from UI (e.g. "Enable sound" button). */
export function initializeAudio(): Promise<void> {
  return audioEngine.initialize()
}

declare global {
  interface Window {
    /** Development-only handle used by Playwright tests. */
    __VOCAL_PIANO__?: { audioEngine: AudioEngine; pianoController: PianoController }
  }
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.__VOCAL_PIANO__ = { audioEngine, pianoController }
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    pianoController.releaseAll()
    audioEngine.dispose()
  })
}
