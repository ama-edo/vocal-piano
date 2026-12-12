import { AudioEngine } from '../engines/audio/AudioEngine'
import { createPianoSampler, startToneContext } from '../engines/audio/PianoSampler'
import { createWebAudioMetronomePort } from '../engines/metronome/MetronomeAudio'
import { MetronomeEngine } from '../engines/metronome/MetronomeEngine'
import { PianoController } from '../engines/piano/PianoController'
import { PlaybackEngine } from '../engines/playback/PlaybackEngine'
import { PianoRecordingEngine } from '../engines/recording/PianoRecordingEngine'
import { RecordingPlaybackEngine } from '../engines/recording/RecordingPlaybackEngine'
import { VocalPitchEngine } from '../engines/vocal/VocalPitchEngine'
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

export const playbackEngine = new PlaybackEngine({
  ensureAudioReady: async () => {
    if (!audioEngine.isReady()) {
      await audioEngine.initialize()
    }
    return audioEngine.isReady()
  },
  noteOn: (midi, source, velocity) => pianoController.noteOn(midi, source, velocity),
  noteOff: (midi, source) => pianoController.noteOff(midi, source),
})

export const metronomeEngine = new MetronomeEngine(createWebAudioMetronomePort())

export const vocalPitchEngine = new VocalPitchEngine()

export const pianoRecordingEngine = new PianoRecordingEngine()

export const recordingPlaybackEngine = new RecordingPlaybackEngine({
  ensureAudioReady: async () => {
    if (!audioEngine.isReady()) {
      await audioEngine.initialize()
    }
    return audioEngine.isReady()
  },
  noteOn: (midi, source, velocity) => pianoController.noteOn(midi, source, velocity),
  noteOff: (midi, source) => pianoController.noteOff(midi, source),
})

// Unified piano input pipeline -> PianoRecordingEngine (user inputs only).
const unsubscribeRecordingStream = pianoController.subscribeNoteEvents(
  pianoRecordingEngine.handleNoteEvent,
)

const handleRecordingWindowBlur = () => {
  pianoRecordingEngine.handleWindowBlur()
}

if (typeof window !== 'undefined') {
  window.addEventListener('blur', handleRecordingWindowBlur)
}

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
    unsubscribeRecordingStream()
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', handleRecordingWindowBlur)
    }
    recordingPlaybackEngine.dispose()
    pianoRecordingEngine.dispose()
    vocalPitchEngine.dispose()
    metronomeEngine.dispose()
    playbackEngine.dispose()
    pianoController.releaseAll()
    audioEngine.dispose()
  })
}
