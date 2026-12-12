import { AlertTriangle, Mic, MicOff } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { getPianoKeyMusicInfo } from '../../engines/music/key'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import { useVocalPitchEngine } from '../../hooks/useVocalPitchEngine'
import { vocalPitchEngine } from '../../runtime/pianoRuntime'
import type { MicrophoneStatus } from '../../types/vocal'
import { SolfegeLabel } from '../music/SolfegeLabel'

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

  // Release microphone resources automatically when the monitor is hidden/unmounted.
  useEffect(() => {
    return () => {
      vocalPitchEngine.stop()
    }
  }, [])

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
      className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-xl bg-slate-900/75 px-4 py-2.5 text-xs text-slate-200 ring-1 ring-white/10"
    >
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
    </section>
  )
}
