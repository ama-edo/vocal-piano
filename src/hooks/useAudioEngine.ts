import { useEffect } from 'react'
import { preloadAudioLibrary } from '../engines/audio/PianoSampler'
import { audioEngine } from '../runtime/pianoRuntime'
import { usePianoStore } from '../stores/usePianoStore'

/**
 * Bridges the audio engine and Zustand. Mount once (in App):
 * - mirrors engine loading state into the store,
 * - pushes store volume changes to the engine,
 * - warms the Tone.js module so the first gesture starts audio quickly.
 */
export function useAudioEngine(): void {
  useEffect(() => {
    preloadAudioLibrary().catch((error: unknown) => {
      console.warn('[useAudioEngine] Tone.js preload failed; will retry on demand.', error)
    })

    const { setAudioState } = usePianoStore.getState()
    setAudioState(audioEngine.getState())
    const unsubscribeAudio = audioEngine.subscribe(setAudioState)

    audioEngine.setVolume(usePianoStore.getState().volume)
    const unsubscribeVolume = usePianoStore.subscribe((state, previous) => {
      if (state.volume !== previous.volume) audioEngine.setVolume(state.volume)
    })

    return () => {
      unsubscribeAudio()
      unsubscribeVolume()
    }
  }, [])
}
