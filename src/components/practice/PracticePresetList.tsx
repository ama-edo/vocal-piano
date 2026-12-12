import { Plus, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import {
  applyPracticePreset,
  captureCurrentSettingsSnapshot,
  resetAllPracticeSettings,
} from '../../services/practicePresetActions'
import { usePracticePresetStore } from '../../stores/usePracticePresetStore'
import type { PracticePreset } from '../../types/practice'
import { CreatePresetDialog } from './CreatePresetDialog'
import { DeletePresetDialog } from './DeletePresetDialog'
import { EditPresetDialog } from './EditPresetDialog'
import { PracticePresetCard } from './PracticePresetCard'

export interface PracticePresetListProps {
  onClose?: () => void
}

type ActiveDialog =
  | { kind: 'create' }
  | { kind: 'edit'; preset: PracticePreset }
  | { kind: 'delete'; preset: PracticePreset }
  | null

/**
 * Practice preset manager (Phase 3.6).
 * Supports creating from current settings, viewing, applying, renaming,
 * deleting presets, and resetting all settings to defaults.
 */
export function PracticePresetList({ onClose }: PracticePresetListProps) {
  const presets = usePracticePresetStore((state) => state.presets)
  const createPreset = usePracticePresetStore((state) => state.createPreset)
  const updatePreset = usePracticePresetStore((state) => state.updatePreset)
  const deletePreset = usePracticePresetStore((state) => state.deletePreset)

  const [dialog, setDialog] = useState<ActiveDialog>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const handleCreate = (data: { name: string; description: string }) => {
    const snapshot = captureCurrentSettingsSnapshot()
    const created = createPreset({
      name: data.name,
      description: data.description,
      ...snapshot,
    })
    if (created) {
      setDialog(null)
      setStatusMessage(`Saved preset "${created.name}".`)
    }
  }

  const handleEdit = (id: string, updates: { name: string; description: string }) => {
    const updated = updatePreset(id, updates)
    if (updated) {
      setDialog(null)
      setStatusMessage(`Renamed preset to "${updated.name}".`)
    }
  }

  const handleDelete = (preset: PracticePreset) => {
    deletePreset(preset.id)
    setDialog(null)
    setStatusMessage(`Deleted preset "${preset.name}".`)
  }

  const handleApply = (preset: PracticePreset) => {
    applyPracticePreset(preset)
    setStatusMessage(`Applied preset "${preset.name}".`)
  }

  const handleResetAll = () => {
    resetAllPracticeSettings()
    setStatusMessage('Reset all settings to defaults.')
  }

  return (
    <div className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-2xl bg-slate-900 text-slate-100 shadow-2xl ring-1 ring-white/15">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Practice Presets</h2>
          <p className="text-xs text-slate-400">
            Save and reuse key, scale, octave range, label, and keyboard settings.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close practice presets"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="space-y-3 overflow-y-auto px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusMessage(null)
              setDialog({ kind: 'create' })
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Plus className="size-3.5" aria-hidden />
            <span>Save current settings</span>
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-700"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            <span>Reset all settings</span>
          </button>
        </div>

        {statusMessage && (
          <p
            role="status"
            className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200 ring-1 ring-emerald-500/25"
          >
            {statusMessage}
          </p>
        )}

        {dialog?.kind === 'create' && (
          <CreatePresetDialog onSave={handleCreate} onCancel={() => setDialog(null)} />
        )}

        {dialog?.kind === 'edit' && (
          <EditPresetDialog
            preset={dialog.preset}
            onSave={(updates) => handleEdit(dialog.preset.id, updates)}
            onCancel={() => setDialog(null)}
          />
        )}

        {dialog?.kind === 'delete' && (
          <DeletePresetDialog
            preset={dialog.preset}
            onConfirm={() => handleDelete(dialog.preset)}
            onCancel={() => setDialog(null)}
          />
        )}

        {presets.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No saved presets yet. Configure the piano and click &ldquo;Save current settings&rdquo;
            to create your first preset.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Saved practice presets">
            {presets.map((preset) => (
              <PracticePresetCard
                key={preset.id}
                preset={preset}
                onApply={() => handleApply(preset)}
                onEdit={() => {
                  setStatusMessage(null)
                  setDialog({ kind: 'edit', preset })
                }}
                onDelete={() => {
                  setStatusMessage(null)
                  setDialog({ kind: 'delete', preset })
                }}
              />
            ))}
          </ul>
        )}
      </div>

      {onClose && (
        <div className="flex justify-end border-t border-white/10 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}
