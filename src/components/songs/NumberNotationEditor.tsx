import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useId, useMemo } from 'react'
import { parseNumberNotation } from '../../engines/notation/NotationEngine'
import type { MusicKeyConfig } from '../../types/music'
import type { TimeSignature, VoicePart } from '../../types/song'
import { VOICE_PART_LABELS } from '../../types/song'

export interface NumberNotationEditorProps {
  part: VoicePart
  keyConfig: MusicKeyConfig
  timeSignature: TimeSignature
  onChange(notation: string): void
}

/** Number-notation editor with live Music Engine validation & measure summary. */
export function NumberNotationEditor({
  part,
  keyConfig,
  timeSignature,
  onChange,
}: NumberNotationEditorProps) {
  const inputId = useId()
  const label = part.label ?? VOICE_PART_LABELS[part.name]

  const parsed = useMemo(
    () =>
      parseNumberNotation(part.notation, {
        keyConfig,
        partOctaveOffset: part.octaveOffset,
        timeSignature,
      }),
    [part.notation, part.octaveOffset, keyConfig, timeSignature],
  )

  const playableCount = parsed.notes.filter((n) => !n.isRest).length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-xs font-medium text-slate-300">
          {label} number notation
        </label>
        <span className="font-mono text-[11px] text-slate-400" data-testid="notation-summary">
          {playableCount} notes · {parsed.totalBeats} beats · {parsed.measureCount} bars
        </span>
      </div>

      <textarea
        id={inputId}
        aria-label="Number notation"
        rows={3}
        value={part.notation}
        onChange={(event) => onChange(event.target.value)}
        placeholder="e.g. 1 2 3 4 | 5 - [6 5] 4 | 3 2 1 - ||"
        className="w-full rounded-lg bg-slate-950/80 px-3 py-2 font-mono text-sm text-slate-100 ring-1 ring-white/10 focus:ring-sky-400 focus:outline-none"
      />

      <p className="text-[11px] text-slate-400">
        Syntax: <kbd className="font-mono text-slate-300">1–7</kbd> notes,{' '}
        <kbd className="font-mono text-slate-300">0</kbd> rest,{' '}
        <kbd className="font-mono text-slate-300">#</kbd>/<kbd className="font-mono text-slate-300">b</kbd>{' '}
        accidentals, <kbd className="font-mono text-slate-300">&apos;</kbd>/
        <kbd className="font-mono text-slate-300">,</kbd> octaves,{' '}
        <kbd className="font-mono text-slate-300">-</kbd> hold,{' '}
        <kbd className="font-mono text-slate-300">[1 2]</kbd> subdivide,{' '}
        <kbd className="font-mono text-slate-300">|</kbd> bar.
      </p>

      {parsed.errors.length > 0 && (
        <div
          role="alert"
          data-testid="notation-errors"
          className="space-y-1 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200 ring-1 ring-rose-500/30"
        >
          {parsed.errors.slice(0, 3).map((err, index) => (
            <p key={`${err.index}-${index}`} className="flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                Bar {err.measure}: {err.message}
              </span>
            </p>
          ))}
        </div>
      )}

      {parsed.valid && parsed.warnings.length > 0 && (
        <div
          role="status"
          data-testid="notation-warnings"
          className="space-y-1 rounded-lg bg-amber-500/15 px-3 py-2 text-xs text-amber-200 ring-1 ring-amber-400/30"
        >
          {parsed.warnings.slice(0, 2).map((warn, index) => (
            <p key={`${warn.index}-${index}`}>{warn.message}</p>
          ))}
        </div>
      )}

      {parsed.valid && parsed.warnings.length === 0 && part.notation.trim().length > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-emerald-300">
          <CheckCircle2 className="size-3.5" aria-hidden />
          <span>Notation valid</span>
        </p>
      )}
    </div>
  )
}
