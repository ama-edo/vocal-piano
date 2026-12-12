import { Check, Pencil, Trash2 } from 'lucide-react'
import { resolveKey } from '../../engines/music/key'
import { formatSpelledMidi } from '../../engines/music/spelling'
import type { PracticePreset } from '../../types/practice'
import type { LabelDisplayMode } from '../../types/settings'
import { formatKeyName } from '../../utils/musicFormatting'

export interface PracticePresetCardProps {
  preset: PracticePreset
  onApply(): void
  onEdit(): void
  onDelete(): void
}

const LABEL_MODE_TEXT: Readonly<Record<LabelDisplayMode, string>> = {
  both: 'Note + Solfege',
  note: 'Note only',
  solfege: 'Solfege only',
  none: 'No labels',
}

/** Displays a single saved practice preset with summary metadata and actions. */
export function PracticePresetCard({
  preset,
  onApply,
  onEdit,
  onDelete,
}: PracticePresetCardProps) {
  const resolved = resolveKey(preset.keyConfig)
  const keyName = formatKeyName(resolved)
  const refDoLabel = formatSpelledMidi(resolved.referenceDoMidi, resolved.doNote)
  const rangeText = `C${preset.pianoRange.startOctave}–C${preset.pianoRange.endOctave}`
  const labelText = LABEL_MODE_TEXT[preset.displayConfig.labelDisplayMode]

  return (
    <li
      data-testid={`preset-card-${preset.id}`}
      className="space-y-2.5 rounded-xl bg-slate-800/70 p-3.5 ring-1 ring-white/10"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-100">{preset.name}</h3>
          {preset.description && (
            <p className="mt-0.5 text-xs text-slate-400">{preset.description}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onApply}
            aria-label={`Apply preset ${preset.name}`}
            className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Check className="size-3.5" aria-hidden />
            <span>Apply</span>
          </button>
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Rename preset ${preset.name}`}
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <Pencil className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete preset ${preset.name}`}
            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
          >
            <Trash2 className="size-3.5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
        <span className="rounded bg-slate-900/80 px-2 py-0.5 font-medium ring-1 ring-white/5">
          {keyName}
        </span>
        <span className="rounded bg-slate-900/80 px-2 py-0.5 font-mono ring-1 ring-white/5">
          Do = {refDoLabel}
        </span>
        <span className="rounded bg-slate-900/80 px-2 py-0.5 font-mono ring-1 ring-white/5">
          {rangeText}
        </span>
        <span className="rounded bg-slate-900/80 px-2 py-0.5 ring-1 ring-white/5">
          {labelText}
        </span>
      </div>
    </li>
  )
}
