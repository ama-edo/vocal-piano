import { Trash2 } from 'lucide-react'
import { getKeyLabel } from '../../engines/keyboard/keyboardMapping'

export interface KeyboardKeyAssignmentProps {
  code: string
  midi: number
  noteName: string
  isCapturing: boolean
  onStartCapture(): void
  onCancelCapture(): void
  onRemove(): void
}

/** Single row in the keyboard mapping table: note, assigned key, change & remove controls. */
export function KeyboardKeyAssignment({
  code,
  noteName,
  isCapturing,
  onStartCapture,
  onCancelCapture,
  onRemove,
}: KeyboardKeyAssignmentProps) {
  const keyLabel = getKeyLabel(code)

  return (
    <li
      data-testid={`mapping-row-${code}`}
      className="flex items-center justify-between gap-3 rounded-lg bg-slate-800/70 px-3 py-2 ring-1 ring-white/5"
    >
      <div className="flex items-center gap-3">
        <span className="w-10 font-mono text-sm font-semibold text-slate-200">{noteName}</span>
        <kbd
          className={`inline-flex min-w-8 items-center justify-center rounded px-2 py-0.5 font-mono text-xs font-semibold uppercase ${
            isCapturing
              ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400'
              : 'bg-slate-900 text-slate-100 ring-1 ring-white/15'
          }`}
        >
          {isCapturing ? 'Press key…' : keyLabel}
        </kbd>
      </div>

      <div className="flex items-center gap-1.5">
        {isCapturing ? (
          <button
            type="button"
            onClick={onCancelCapture}
            className="rounded-md bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-600"
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartCapture}
            aria-label={`Change key for ${noteName}`}
            className="rounded-md bg-slate-700/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-600"
          >
            Change
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove key ${keyLabel} for ${noteName}`}
          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
        >
          <Trash2 className="size-3.5" aria-hidden />
        </button>
      </div>
    </li>
  )
}
