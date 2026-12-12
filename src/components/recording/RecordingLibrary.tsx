import { Disc, Pencil, Play, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useRecordingStore } from '../../stores/useRecordingStore'
import { formatDurationMs } from '../../utils/musicFormatting'
import { VocalPracticeMode } from './VocalPracticeMode'

export interface RecordingLibraryProps {
  onClose?: () => void
}

/** Local MIDI recording library & vocal accompaniment launcher (Phase 4.10). */
export function RecordingLibrary({ onClose }: RecordingLibraryProps) {
  const recordings = useRecordingStore((state) => state.recordings)
  const selectedRecordingId = useRecordingStore((state) => state.selectedRecordingId)
  const selectRecording = useRecordingStore((state) => state.selectRecording)
  const renameRecording = useRecordingStore((state) => state.renameRecording)
  const deleteRecording = useRecordingStore((state) => state.deleteRecording)

  const [renamingId, setRenamingId] = useState<string | null>(null)
  const [renameDraft, setRenameDraft] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const selected = recordings.find((r) => r.id === selectedRecordingId) ?? null

  const handleRenameSubmit = (event: FormEvent, id: string) => {
    event.preventDefault()
    if (renameRecording(id, renameDraft)) {
      setRenamingId(null)
      setRenameDraft('')
    }
  }

  return (
    <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-2xl bg-slate-900 text-slate-100 shadow-2xl ring-1 ring-white/15">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-rose-500/15 p-1.5 text-rose-300">
            <Disc className="size-4" aria-hidden />
          </div>
          <div>
            <h2 className="text-base font-semibold">
              {selected ? selected.name : 'Piano Recordings & Vocal Accompaniment'}
            </h2>
            <p className="text-xs text-slate-400">
              Replay saved MIDI performances with speed/transpose/loop and practice singing along.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recordings"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="space-y-4 overflow-y-auto px-5 py-4">
        {selected ? (
          <VocalPracticeMode recording={selected} onBack={() => selectRecording(null)} />
        ) : recordings.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            No saved piano recordings yet. Use the &ldquo;Rec&rdquo; button in the bottom bar to
            record a performance and save it here.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Saved piano recordings">
            {recordings.map((rec) => (
              <li
                key={rec.id}
                data-testid={`recording-item-${rec.id}`}
                className="space-y-2 rounded-xl bg-slate-800/70 p-3.5 ring-1 ring-white/10"
              >
                {renamingId === rec.id ? (
                  <form
                    onSubmit={(event) => handleRenameSubmit(event, rec.id)}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      aria-label="Rename recording"
                      value={renameDraft}
                      onChange={(event) => setRenameDraft(event.target.value)}
                      className="flex-1 rounded-md bg-slate-900 px-2.5 py-1 text-sm text-slate-100 ring-1 ring-sky-400/50"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="rounded-md bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenamingId(null)}
                      className="rounded-md bg-slate-700 px-2.5 py-1 text-xs text-slate-200"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-slate-100">{rec.name}</h3>
                      <div className="mt-1 flex flex-wrap gap-2 font-mono text-[11px] text-slate-400">
                        <span>{formatDurationMs(rec.durationMs)}</span>
                        <span>·</span>
                        <span>{rec.events.length} notes</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => selectRecording(rec.id)}
                        aria-label={`Practice recording ${rec.name}`}
                        className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                      >
                        <Play className="size-3.5" aria-hidden />
                        <span>Practice</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(rec.id)
                          setRenameDraft(rec.name)
                        }}
                        aria-label={`Rename recording ${rec.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
                      >
                        <Pencil className="size-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(rec.id)}
                        aria-label={`Delete recording ${rec.name}`}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                      </button>
                    </div>
                  </div>
                )}

                {confirmDeleteId === rec.id && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-100 ring-1 ring-rose-500/30">
                    <span>Delete &ldquo;{rec.name}&rdquo;?</span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteRecording(rec.id)
                          setConfirmDeleteId(null)
                        }}
                        className="rounded bg-rose-500 px-2 py-1 text-xs font-semibold text-white"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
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
