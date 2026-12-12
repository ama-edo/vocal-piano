import { useId, useState, type FormEvent } from 'react'

export interface CreatePresetDialogProps {
  onSave(data: { name: string; description: string }): void
  onCancel(): void
}

/** Form panel to save the current piano & music configuration as a new preset. */
export function CreatePresetDialog({ onSave, onCancel }: CreatePresetDialogProps) {
  const nameId = useId()
  const descId = useId()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('Preset name is required.')
      return
    }
    onSave({ name: name.trim(), description: description.trim() })
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Create practice preset"
      className="space-y-3 rounded-xl bg-slate-800 p-4 ring-1 ring-sky-400/30"
    >
      <h3 className="text-sm font-semibold text-slate-100">Save current settings as preset</h3>

      <div className="space-y-1">
        <label htmlFor={nameId} className="block text-xs font-medium text-slate-300">
          Preset name
        </label>
        <input
          id={nameId}
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (error) setError(null)
          }}
          placeholder="e.g. Choir Practice — G Major"
          className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-slate-100 ring-1 ring-white/10 focus:ring-sky-400 focus:outline-none"
          autoFocus
        />
      </div>

      <div className="space-y-1">
        <label htmlFor={descId} className="block text-xs font-medium text-slate-300">
          Description (optional)
        </label>
        <input
          id={descId}
          type="text"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Short note about this practice setup"
          className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-slate-100 ring-1 ring-white/10 focus:ring-sky-400 focus:outline-none"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-rose-300">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-600"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
        >
          Save preset
        </button>
      </div>
    </form>
  )
}
