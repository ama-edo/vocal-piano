import { Edit3, Music, Plus, Trash2, X } from 'lucide-react'
import { useId, useState, type FormEvent } from 'react'
import { resolveKey } from '../../engines/music/key'
import { getMeasureCount } from '../../engines/song/SongEngine'
import { toMusicKeyConfig, useMusicStore } from '../../stores/useMusicStore'
import { useSongStore } from '../../stores/useSongStore'
import { formatKeyName } from '../../utils/musicFormatting'
import { SongEditor } from './SongEditor'

export interface SongLibraryProps {
  onClose?: () => void
}

/** Local song library & SATB editor modal (Phase 4.3). */
export function SongLibrary({ onClose }: SongLibraryProps) {
  const songs = useSongStore((state) => state.songs)
  const activeSongId = useSongStore((state) => state.activeSongId)
  const createSong = useSongStore((state) => state.createSong)
  const deleteSong = useSongStore((state) => state.deleteSong)
  const selectSong = useSongStore((state) => state.selectSong)

  const newTitleId = useId()
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const activeSong = songs.find((song) => song.id === activeSongId) ?? null

  const handleCreate = (event: FormEvent) => {
    event.preventDefault()
    if (!newTitle.trim()) {
      setFormError('Song title is required.')
      return
    }
    createSong({
      title: newTitle.trim(),
      keyConfig: toMusicKeyConfig(useMusicStore.getState()),
    })
    setNewTitle('')
    setFormError(null)
    setCreating(false)
  }

  return (
    <div className="flex max-h-[88dvh] w-full max-w-2xl flex-col rounded-2xl bg-slate-900 text-slate-100 shadow-2xl ring-1 ring-white/15">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-sky-500/15 p-1.5 text-sky-300">
            <Music className="size-4" aria-hidden />
          </div>
          <div>
            <h2 className="text-base font-semibold">
              {activeSong ? activeSong.title : 'Song Library & SATB Tracks'}
            </h2>
            <p className="text-xs text-slate-400">
              Create and edit choir songs with independent Soprano, Alto, Tenor, and Bass tracks.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close song library"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="space-y-4 overflow-y-auto px-5 py-4">
        {activeSong ? (
          <SongEditor song={activeSong} onBack={() => selectSong(null)} />
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">
                {songs.length} {songs.length === 1 ? 'song' : 'songs'} saved locally
              </span>
              <button
                type="button"
                onClick={() => {
                  setCreating(true)
                  setFormError(null)
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                <Plus className="size-3.5" aria-hidden />
                <span>New song</span>
              </button>
            </div>

            {creating && (
              <form
                onSubmit={handleCreate}
                aria-label="Create new song"
                className="space-y-3 rounded-xl bg-slate-800 p-4 ring-1 ring-sky-400/30"
              >
                <div className="space-y-1">
                  <label htmlFor={newTitleId} className="block text-xs font-medium text-slate-300">
                    New song title
                  </label>
                  <input
                    id={newTitleId}
                    type="text"
                    value={newTitle}
                    onChange={(event) => {
                      setNewTitle(event.target.value)
                      if (formError) setFormError(null)
                    }}
                    placeholder="e.g. Amazing Grace"
                    className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-sm text-slate-100 ring-1 ring-white/10"
                    autoFocus
                  />
                </div>
                {formError && (
                  <p role="alert" className="text-xs text-rose-300">
                    {formError}
                  </p>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCreating(false)}
                    className="rounded-md bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    Create song
                  </button>
                </div>
              </form>
            )}

            {songs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No songs yet. Click &ldquo;New song&rdquo; to create your first SATB choir piece.
              </p>
            ) : (
              <ul className="space-y-2" aria-label="Saved songs">
                {songs.map((song) => {
                  const keyName = formatKeyName(resolveKey(song.keyConfig))
                  const measures = getMeasureCount(song)
                  const confirming = confirmDeleteId === song.id

                  return (
                    <li
                      key={song.id}
                      data-testid={`song-item-${song.id}`}
                      className="space-y-2 rounded-xl bg-slate-800/70 p-3.5 ring-1 ring-white/10"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-slate-100">
                            {song.title}
                          </h3>
                          {song.composer && (
                            <p className="text-xs text-slate-400">{song.composer}</p>
                          )}
                          <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-slate-300">
                            <span className="rounded bg-slate-900/80 px-2 py-0.5 ring-1 ring-white/5">
                              {keyName}
                            </span>
                            <span className="rounded bg-slate-900/80 px-2 py-0.5 font-mono ring-1 ring-white/5">
                              {song.tempoBpm} BPM
                            </span>
                            <span className="rounded bg-slate-900/80 px-2 py-0.5 font-mono ring-1 ring-white/5">
                              {song.timeSignature.beatsPerMeasure}/{song.timeSignature.beatUnit}
                            </span>
                            <span className="rounded bg-slate-900/80 px-2 py-0.5 font-mono ring-1 ring-white/5">
                              {measures} {measures === 1 ? 'bar' : 'bars'}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => selectSong(song.id)}
                            aria-label={`Edit song ${song.title}`}
                            className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
                          >
                            <Edit3 className="size-3.5" aria-hidden />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(song.id)}
                            aria-label={`Delete song ${song.title}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                          </button>
                        </div>
                      </div>

                      {confirming && (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-100 ring-1 ring-rose-500/30">
                          <span>Delete &ldquo;{song.title}&rdquo;?</span>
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
                                deleteSong(song.id)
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
                  )
                })}
              </ul>
            )}
          </>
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
