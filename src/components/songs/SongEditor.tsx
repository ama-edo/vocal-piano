import { ArrowLeft } from 'lucide-react'
import { useId } from 'react'
import { getTonicOptions } from '../../engines/music/key'
import { SCALE_TYPE_LABELS } from '../../engines/music/scale'
import { useSongStore } from '../../stores/useSongStore'
import type { ScaleType, Tonic } from '../../types/music'
import { SCALE_TYPES } from '../../types/music'
import type { BeatUnit, Song } from '../../types/song'
import { MAX_TEMPO_BPM, MIN_TEMPO_BPM } from '../../types/song'
import { SATBTrackEditor } from './SATBTrackEditor'
import { SongPlaybackControls } from './SongPlaybackControls'

export interface SongEditorProps {
  song: Song
  onBack(): void
}

const TIME_SIGNATURES: readonly { label: string; beatsPerMeasure: number; beatUnit: BeatUnit }[] = [
  { label: '4/4', beatsPerMeasure: 4, beatUnit: 4 },
  { label: '3/4', beatsPerMeasure: 3, beatUnit: 4 },
  { label: '2/4', beatsPerMeasure: 2, beatUnit: 4 },
  { label: '6/8', beatsPerMeasure: 6, beatUnit: 8 },
]

/** Edits song metadata (title, composer, key, scale, tempo, meter) and SATB tracks. */
export function SongEditor({ song, onBack }: SongEditorProps) {
  const updateSongMetadata = useSongStore((state) => state.updateSongMetadata)

  const titleId = useId()
  const composerId = useId()
  const tonicId = useId()
  const scaleId = useId()
  const tempoId = useId()
  const meterId = useId()

  const tonicOptions = getTonicOptions(song.keyConfig.scaleType, song.keyConfig.accidentalPreference)
  const meterValue = `${song.timeSignature.beatsPerMeasure}/${song.timeSignature.beatUnit}`

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        <span>Back to song library</span>
      </button>

      <div className="grid gap-3 rounded-xl bg-slate-800/50 p-3.5 ring-1 ring-white/10 sm:grid-cols-2">
        <div className="space-y-1">
          <label htmlFor={titleId} className="block text-xs text-slate-400">
            Song title
          </label>
          <input
            id={titleId}
            type="text"
            value={song.title}
            onChange={(event) => updateSongMetadata(song.id, { title: event.target.value })}
            className="w-full rounded-lg bg-slate-900 px-2.5 py-1.5 text-sm text-slate-100 ring-1 ring-white/10"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor={composerId} className="block text-xs text-slate-400">
            Composer (optional)
          </label>
          <input
            id={composerId}
            type="text"
            value={song.composer ?? ''}
            onChange={(event) => updateSongMetadata(song.id, { composer: event.target.value })}
            placeholder="e.g. Traditional"
            className="w-full rounded-lg bg-slate-900 px-2.5 py-1.5 text-sm text-slate-100 ring-1 ring-white/10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor={tonicId} className="text-xs text-slate-400">
              Song key
            </label>
            <select
              id={tonicId}
              value={song.keyConfig.tonic}
              onChange={(event) =>
                updateSongMetadata(song.id, {
                  keyConfig: { ...song.keyConfig, tonic: event.target.value as Tonic },
                })
              }
              className="rounded-lg bg-slate-900 px-2 py-1 text-xs font-semibold ring-1 ring-white/10"
            >
              {tonicOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor={scaleId} className="text-xs text-slate-400">
              Scale
            </label>
            <select
              id={scaleId}
              value={song.keyConfig.scaleType}
              onChange={(event) =>
                updateSongMetadata(song.id, {
                  keyConfig: { ...song.keyConfig, scaleType: event.target.value as ScaleType },
                })
              }
              className="rounded-lg bg-slate-900 px-2 py-1 text-xs ring-1 ring-white/10"
            >
              {SCALE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {SCALE_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor={tempoId} className="text-xs text-slate-400">
              BPM
            </label>
            <input
              id={tempoId}
              type="number"
              min={MIN_TEMPO_BPM}
              max={MAX_TEMPO_BPM}
              value={song.tempoBpm}
              onChange={(event) =>
                updateSongMetadata(song.id, { tempoBpm: Number(event.target.value) })
              }
              className="w-16 rounded-lg bg-slate-900 px-2 py-1 font-mono text-xs ring-1 ring-white/10"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor={meterId} className="text-xs text-slate-400">
              Meter
            </label>
            <select
              id={meterId}
              value={meterValue}
              onChange={(event) => {
                const match = TIME_SIGNATURES.find((ts) => ts.label === event.target.value)
                if (match) {
                  updateSongMetadata(song.id, {
                    timeSignature: {
                      beatsPerMeasure: match.beatsPerMeasure,
                      beatUnit: match.beatUnit,
                    },
                  })
                }
              }}
              className="rounded-lg bg-slate-900 px-2 py-1 font-mono text-xs ring-1 ring-white/10"
            >
              {TIME_SIGNATURES.map((ts) => (
                <option key={ts.label} value={ts.label}>
                  {ts.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <SongPlaybackControls song={song} />

      <SATBTrackEditor song={song} />
    </div>
  )
}
