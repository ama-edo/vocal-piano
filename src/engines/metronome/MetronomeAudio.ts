import { preloadAudioLibrary, startToneContext } from '../audio/PianoSampler'
import type { MetronomeAudioPort } from './MetronomeEngine'

const ACCENT_FREQ_HZ = 1000
const REGULAR_FREQ_HZ = 750
const CLICK_DURATION_SEC = 0.035

/**
 * Web Audio click synthesizer for the metronome.
 * Uses a short oscillator envelope on Tone.js's shared AudioContext so no
 * external audio files are required.
 */
export function createWebAudioMetronomePort(): MetronomeAudioPort {
  return {
    ensureReady: async () => {
      try {
        await startToneContext()
        return true
      } catch {
        return false
      }
    },

    playClick: (isAccent, volume) => {
      if (volume <= 0) return
      void preloadAudioLibrary().then((Tone) => {
        try {
          const raw = Tone.getContext().rawContext as AudioContext
          if (!raw || raw.state !== 'running') return

          const now = raw.currentTime
          const osc = raw.createOscillator()
          const gain = raw.createGain()

          osc.type = 'triangle'
          osc.frequency.setValueAtTime(isAccent ? ACCENT_FREQ_HZ : REGULAR_FREQ_HZ, now)

          const peak = Math.min(Math.max(volume, 0), 1) * (isAccent ? 0.6 : 0.4)
          gain.gain.setValueAtTime(peak, now)
          gain.gain.exponentialRampToValueAtTime(0.001, now + CLICK_DURATION_SEC)

          osc.connect(gain)
          gain.connect(raw.destination)
          osc.start(now)
          osc.stop(now + CLICK_DURATION_SEC)
        } catch {
          // Ignore click errors in environments without Web Audio.
        }
      })
    },
  }
}
