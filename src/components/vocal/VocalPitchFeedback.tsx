import { Volume2 } from 'lucide-react'
import { useId, useMemo } from 'react'
import { getPianoKeyMusicInfo } from '../../engines/music/key'
import {
  DEFAULT_PITCH_TOLERANCE_CENTS,
  evaluateVocalPitchFeedback,
} from '../../engines/vocal/pitchFeedback'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import type { PitchDetectionResult, VocalPitchStatus } from '../../types/vocal'
import { createOctaveRange } from '../../utils/pianoLayout'

export interface VocalPitchFeedbackProps {
  targetMidi: number
  detected: PitchDetectionResult | null
  toleranceCents?: number
  autoTarget?: boolean
  onTargetChange?(midi: number): void
  onToleranceChange?(cents: number): void
  onAutoTargetChange?(enabled: boolean): void
  onPlayTarget?(midi: number): void
}

const TARGET_MIDIS = (() => {
  const { startMidi, endMidi } = createOctaveRange(2, 4) // C2–C6
  return Array.from({ length: endMidi - startMidi + 1 }, (_, index) => startMidi + index)
})()

const TOLERANCE_OPTIONS = [10, 20, 35] as const

const STATUS_STYLE: Readonly<Record<VocalPitchStatus, string>> = {
  'in-tune': 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40',
  flat: 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40',
  sharp: 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40',
  'no-signal': 'bg-slate-800 text-slate-400 ring-1 ring-white/10',
}

/**
 * Real-time vocal pitch feedback widget (Phase 4.7).
 * Compares detected vocal pitch against a target note, displays flat/in-tune/sharp
 * status, cents difference, visual tuning gauge, and configurable tolerance.
 */
export function VocalPitchFeedback({
  targetMidi,
  detected,
  toleranceCents = DEFAULT_PITCH_TOLERANCE_CENTS,
  autoTarget = true,
  onTargetChange,
  onToleranceChange,
  onAutoTargetChange,
  onPlayTarget,
}: VocalPitchFeedbackProps) {
  const targetId = useId()
  const toleranceId = useId()
  const resolvedKey = useResolvedKey()

  const feedback = useMemo(
    () => evaluateVocalPitchFeedback(targetMidi, detected, { toleranceCents }),
    [targetMidi, detected, toleranceCents],
  )

  const targetInfo = useMemo(
    () => getPianoKeyMusicInfo(targetMidi, resolvedKey),
    [targetMidi, resolvedKey],
  )

  const statusText = feedback.isUnreliable
    ? 'Low confidence'
    : feedback.status === 'in-tune'
      ? 'In tune'
      : feedback.status === 'flat'
        ? 'Flat ↓'
        : feedback.status === 'sharp'
          ? 'Sharp ↑'
          : 'No signal'

  const centsLabel =
    feedback.centsDifference !== null
      ? `${feedback.centsDifference > 0 ? '+' : ''}${feedback.centsDifference}¢`
      : '—'

  // Map cents (-50..+50) onto 0%..100% gauge position.
  const clampedCents =
    feedback.centsDifference !== null
      ? Math.max(-50, Math.min(50, feedback.centsDifference))
      : 0
  const needlePercent = ((clampedCents + 50) / 100) * 100

  return (
    <div
      data-testid="vocal-pitch-feedback"
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-2.5 text-xs text-slate-200"
    >
      <div className="flex items-center gap-2">
        <label htmlFor={targetId} className="text-slate-400">
          Target
        </label>
        <select
          id={targetId}
          aria-label="Target note"
          value={targetMidi}
          onChange={(event) => onTargetChange?.(Number(event.target.value))}
          className="rounded bg-slate-800 px-2 py-1 font-mono text-xs ring-1 ring-white/10"
        >
          {TARGET_MIDIS.map((midi) => {
            const info = getPianoKeyMusicInfo(midi, resolvedKey)
            return (
              <option key={midi} value={midi}>
                {info.noteName} ({info.solfege})
              </option>
            )
          })}
        </select>

        {onPlayTarget && (
          <button
            type="button"
            onClick={() => onPlayTarget(targetMidi)}
            aria-label={`Play target note ${targetInfo.noteName}`}
            title="Play target reference note"
            className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-slate-200 ring-1 ring-white/10 hover:bg-slate-700"
          >
            <Volume2 className="size-3.5" aria-hidden />
            <span>Hear</span>
          </button>
        )}

        {onAutoTargetChange && (
          <label className="flex cursor-pointer items-center gap-1 text-slate-400">
            <input
              type="checkbox"
              checked={autoTarget}
              onChange={(event) => onAutoTargetChange(event.target.checked)}
              className="size-3.5 accent-sky-400"
            />
            <span>Follow piano</span>
          </label>
        )}
      </div>

      {/* Feedback status & visual tuning gauge */}
      <div className="flex items-center gap-3">
        <span
          data-testid="pitch-feedback-status"
          data-status={feedback.status}
          data-unreliable={feedback.isUnreliable}
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[feedback.status]}`}
        >
          {statusText}
        </span>

        <div
          className="relative h-2 w-28 overflow-hidden rounded-full bg-slate-800 ring-1 ring-white/10"
          aria-hidden
        >
          {/* Center tolerance zone */}
          <div
            className="absolute top-0 h-full bg-emerald-500/25"
            style={{
              left: `${50 - Math.min(toleranceCents, 50)}%`,
              width: `${Math.min(toleranceCents * 2, 100)}%`,
            }}
          />
          <div className="absolute top-0 left-1/2 h-full w-px bg-white/30" />
          {feedback.centsDifference !== null && (
            <div
              className={`absolute top-0 h-full w-1.5 -translate-x-1/2 rounded-full transition-all duration-75 ${
                feedback.status === 'in-tune'
                  ? 'bg-emerald-400'
                  : feedback.status === 'flat'
                    ? 'bg-amber-400'
                    : 'bg-rose-400'
              }`}
              style={{ left: `${needlePercent}%` }}
            />
          )}
        </div>

        <span className="w-12 text-right font-mono text-slate-300" data-testid="pitch-feedback-cents">
          {centsLabel}
        </span>
      </div>

      {/* Tolerance selector */}
      <div className="flex items-center gap-1.5">
        <label htmlFor={toleranceId} className="text-slate-400">
          Tolerance
        </label>
        <select
          id={toleranceId}
          aria-label="Pitch tolerance"
          value={toleranceCents}
          onChange={(event) => onToleranceChange?.(Number(event.target.value))}
          className="rounded bg-slate-800 px-1.5 py-1 font-mono text-xs ring-1 ring-white/10"
        >
          {TOLERANCE_OPTIONS.map((cents) => (
            <option key={cents} value={cents}>
              ±{cents}¢
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
