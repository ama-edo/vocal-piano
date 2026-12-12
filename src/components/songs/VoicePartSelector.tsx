import { Volume2, VolumeX } from 'lucide-react'
import { useId } from 'react'
import type { VoicePart } from '../../types/song'
import { VOICE_PART_LABELS } from '../../types/song'

export interface VoicePartSelectorProps {
  parts: readonly VoicePart[]
  activePartId: string | null
  soloPartId: string | null
  onSelectPart(partId: string): void
  onToggleEnabled(partId: string): void
  onToggleSolo(partId: string): void
  onVolumeChange(partId: string, volume: number): void
  onOctaveOffsetChange(partId: string, octaveOffset: number): void
}

const OCTAVE_OFFSETS = [-2, -1, 0, 1, 2] as const

/** SATB voice part selector with active indicator, mute, solo, volume, and octave shift. */
export function VoicePartSelector({
  parts,
  activePartId,
  soloPartId,
  onSelectPart,
  onToggleEnabled,
  onToggleSolo,
  onVolumeChange,
  onOctaveOffsetChange,
}: VoicePartSelectorProps) {
  const octaveId = useId()
  const volumeId = useId()
  const activePart = parts.find((p) => p.id === activePartId) ?? parts[0] ?? null

  return (
    <div className="space-y-3">
      <div
        role="tablist"
        aria-label="SATB voice parts"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {parts.map((part) => {
          const isSelected = activePart?.id === part.id
          const isSolo = soloPartId === part.id
          const label = part.label ?? VOICE_PART_LABELS[part.name]
          const noteCount = part.notes.filter((n) => !n.isRest).length

          return (
            <div
              key={part.id}
              data-testid={`voice-part-${part.name}`}
              className={`rounded-xl p-2.5 ring-1 transition-colors ${
                isSelected
                  ? 'bg-sky-500/15 ring-sky-400/60'
                  : 'bg-slate-800/70 ring-white/10 hover:bg-slate-800'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectPart(part.id)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-xs font-semibold text-slate-100">{label}</span>
                <span className="font-mono text-[10px] text-slate-400">{noteCount}n</span>
              </button>

              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleEnabled(part.id)}
                  aria-pressed={part.enabled}
                  aria-label={`${part.enabled ? 'Mute' : 'Enable'} ${label}`}
                  className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    part.enabled
                      ? 'bg-emerald-500/20 text-emerald-200'
                      : 'bg-slate-700 text-slate-400'
                  }`}
                >
                  {part.enabled ? (
                    <Volume2 className="size-3" aria-hidden />
                  ) : (
                    <VolumeX className="size-3" aria-hidden />
                  )}
                  <span>{part.enabled ? 'On' : 'Mute'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSolo(part.id)}
                  aria-pressed={isSolo}
                  aria-label={`Solo ${label}`}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    isSolo
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-700/80 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Solo
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {activePart && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg bg-slate-800/50 px-3 py-2 text-xs text-slate-300 ring-1 ring-white/5">
          <span className="font-semibold text-sky-300" data-testid="active-voice-label">
            Editing: {activePart.label ?? VOICE_PART_LABELS[activePart.name]}
          </span>

          <div className="flex items-center gap-2">
            <label htmlFor={octaveId} className="text-slate-400">
              Octave shift
            </label>
            <select
              id={octaveId}
              aria-label="Part octave shift"
              value={activePart.octaveOffset}
              onChange={(event) =>
                onOctaveOffsetChange(activePart.id, Number(event.target.value))
              }
              className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs ring-1 ring-white/10"
            >
              {OCTAVE_OFFSETS.map((offset) => (
                <option key={offset} value={offset}>
                  {offset > 0 ? `+${offset}` : offset} oct
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor={volumeId} className="text-slate-400">
              Track volume
            </label>
            <input
              id={volumeId}
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(activePart.volume * 100)}
              onChange={(event) =>
                onVolumeChange(activePart.id, Number(event.target.value) / 100)
              }
              className="w-24 accent-sky-400"
            />
            <span className="w-8 text-right font-mono text-[11px] text-slate-400">
              {Math.round(activePart.volume * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
