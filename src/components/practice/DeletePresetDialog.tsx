import { AlertTriangle } from 'lucide-react'
import type { PracticePreset } from '../../types/practice'

export interface DeletePresetDialogProps {
  preset: PracticePreset
  onConfirm(): void
  onCancel(): void
}

/** Confirmation panel before deleting a saved practice preset. */
export function DeletePresetDialog({ preset, onConfirm, onCancel }: DeletePresetDialogProps) {
  return (
    <div
      role="alertdialog"
      aria-label="Delete practice preset"
      className="space-y-3 rounded-xl bg-rose-500/15 p-4 text-xs text-rose-100 ring-1 ring-rose-500/30"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-300" aria-hidden />
        <p>
          Delete preset <strong className="font-semibold">{preset.name}</strong>? This cannot be
          undone.
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-md bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
        >
          Delete
        </button>
      </div>
    </div>
  )
}
