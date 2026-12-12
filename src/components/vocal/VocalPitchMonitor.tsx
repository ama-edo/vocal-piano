import { AlertTriangle, Mic, MicOff } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getPianoKeyMusicInfo } from '../../engines/music/key'
import { DEFAULT_PITCH_TOLERANCE_CENTS } from '../../engines/vocal/pitchFeedback'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import { useVocalPitchEngine } from '../../hooks/useVocalPitchEngine'
import { audioEngine, pianoController, vocalPitchEngine } from '../../runtime/pianoRuntime'
import { usePianoStore } from '../../stores/usePianoStore'
import type { MicrophoneStatus } from '../../types/vocal'
import { SolfegeLabel } from '../music/SolfegeLabel'
import { VocalPitchFeedback } from './VocalPitchFeedback'

const STATUS_LABELS: Readonly<Record<MicrophoneStatus, string>> = {
  idle: 'Mic off',
  requesting: 'Requesting mic…',
  listening: 'Listening',
  denied: 'Permission denied',
  unsupported: 'Unsupported',
  error: 'Mic error',
}

/**
 * Non-blocking real-time vocal pitch monitor (Phase 4.6).
 * Displays microphone status, detected note name, MIDI number, frequency,
 * cents offset, and movable-Do solfege relative to the configured tonic.
 */
export function VocalPitchMonitor() {
  const snapshot = useVocalPitchEngine()
  const resolvedKey = useResolvedKey()
  const [targetMidi, setTargetMidi] = useState<number>(resolvedKey.referenceDoMidi)
  const [toleranceCents, setToleranceCents] = useState<number>(DEFAULT_PITCH_TOLERANCE_CENTS)
  const [autoTarget, setAutoTarget] = useState<boolean>(true)
  const refNoteTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Auto-follow the most recently pressed piano key as the vocal target.
  useEffect(() => {
    if (!autoTarget) return
    return usePianoStore.subscribe((state, prev) => {
      for (const midi of state.activeNotes) {
        if (!prev.activeNotes.has(midi) && midi >= 36 && midi <= 84) {
          setTargetMidi(midi)
          break
        }
      }
    })
  }, [autoTarget])

  // Release microphone resources & reference tone automatically on unmount.
  useEffect(() => {
    return () => {
      vocalPitchEngine.stop()
      if (refNoteTimer.current !== null) {
        clearTimeout(refNoteTimer.current)
      }
      pianoController.releaseSource('vocal:target')
    }
  }, [])

  const handlePlayTarget = async (midi: number) => {
    if (!audioEngine.isReady()) {
      await audioEngine.initialize()
    }
    if (refNoteTimer.current !== null) {
      clearTimeout(refNoteTimer.current)
    }
    pianoController.releaseSource('vocal:target')
    pianoController.noteOn(midi, 'vocal:target', 0.8)
    refNoteTimer.current = setTimeout(() => {
      pianoController.noteOff(midi, 'vocal:target')
      refNoteTimer.current = null
    }, 700)
  }

  const musicInfo = useMemo(
    () => (snapshot.result ? getPianoKeyMusicInfo(snapshot.result.midi, resolvedKey) : null),
    [snapshot.result, resolvedKey],
  )

  const isListening = snapshot.status === 'listening'
  const isBusy = snapshot.status === 'requesting'
  const centsText = snapshot.result
    ? `${snapshot.result.cents > 0 ? '+' : ''}${snapshot.result.cents}¢`
    : '—'

  const handleToggle = () => {
    if (isListening || isBusy) {
      vocalPitchEngine.stop()
    } else {
      void vocalPitchEngine.start()
    }
  }

  return (
    <section
      aria-label="Vocal pitch monitor"
      data-testid="vocal-pitch-monitor"
      className="flex flex-col gap-2.5 rounded-xl bg-slate-900/75 px-4 py-2.5 text-xs text-slate-200 ring-1 ring-white/10"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleToggle}
          disabled={isBusy}
          aria-label={isListening ? 'Stop microphone' : 'Start microphone'}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors disabled:opacity-50 ${
            isListening
              ? 'bg-rose-500 text-white hover:bg-rose-400'
              : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="size-3.5" aria-hidden />
              <span>Stop mic</span>
            </>
          ) : (
            <>
              <Mic className="size-3.5" aria-hidden />
              <span>Start mic</span>
            </>
          )}
        </button>

        <span
          data-testid="mic-status"
          data-status={snapshot.status}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
            isListening
              ? 'bg-emerald-500/20 text-emerald-300'
              : snapshot.status === 'denied' || snapshot.status === 'error'
                ? 'bg-rose-500/20 text-rose-200'
                : 'bg-slate-800 text-slate-400'
          }`}
        >
          {STATUS_LABELS[snapshot.status]}
        </span>
      </div>

      {snapshot.error ? (
        <p role="alert" className="flex items-center gap-1.5 text-rose-300">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          <span>{snapshot.error}</span>
        </p>
      ) : snapshot.result && musicInfo ? (
        <div className="flex flex-wrap items-center gap-4" data-testid="detected-pitch">
          <div className="flex items-center gap-2">
            <span className="font-mono text-base font-bold text-slate-100" data-testid="detected-note">
              {musicInfo.noteName}
            </span>
            <SolfegeLabel
              text={musicInfo.solfege}
              octavePosition={musicInfo.octavePosition}
              className="text-sm font-semibold text-sky-300"
            />
          </div>
          <span className="font-mono text-slate-400" data-testid="detected-midi">
            MIDI {snapshot.result.midi}
          </span>
          <span className="font-mono text-slate-300" data-testid="detected-freq">
            {snapshot.result.frequency.toFixed(1)} Hz
          </span>
          <span className="font-mono text-slate-300" data-testid="detected-cents">
            {centsText}
          </span>
          <span className="font-mono text-slate-400">
            {Math.round(snapshot.result.confidence * 100)}% conf
          </span>
        </div>
      ) : (
        <span className="text-slate-400" data-testid="pitch-idle-message">
          {isListening ? 'Sing a steady note…' : 'Start microphone to detect vocal pitch.'}
        </span>
      )}
      </div>

      <VocalPitchFeedback
        targetMidi={targetMidi}
        detected={snapshot.result}
        toleranceCents={toleranceCents}
        autoTarget={autoTarget}
        onTargetChange={(midi) => {
          setAutoTarget(false)
          setTargetMidi(midi)
        }}
        onToleranceChange={setToleranceCents}
        onAutoTargetChange={setAutoTarget}
        onPlayTarget={(midi) => void handlePlayTarget(midi)}
      />
    </section>
  )
}
