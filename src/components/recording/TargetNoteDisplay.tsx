import { useMemo } from 'react'
import { getPianoKeyMusicInfo } from '../../engines/music/key'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import { SolfegeLabel } from '../music/SolfegeLabel'

export interface TargetNoteDisplayProps {
  targetMidi: number | null
}

/**
 * Displays the active target pitch from a recorded accompaniment using
 * the Phase 2 Music Theory Engine (note name, MIDI, movable-Do solfege, octave).
 */
export function TargetNoteDisplay({ targetMidi }: TargetNoteDisplayProps) {
  const resolvedKey = useResolvedKey()

  const info = useMemo(
    () => (targetMidi !== null ? getPianoKeyMusicInfo(targetMidi, resolvedKey) : null),
    [targetMidi, resolvedKey],
  )

  return (
    <div
      data-testid="target-note-display"
      className="flex items-center justify-between gap-3 rounded-lg bg-slate-800/70 px-3 py-2 text-xs ring-1 ring-white/10"
    >
      <span className="text-slate-400">Target melody note</span>
      {info ? (
        <div className="flex items-center gap-3">
          <span className="font-mono text-sm font-bold text-slate-100" data-testid="target-note-name">
            {info.noteName}
          </span>
          <SolfegeLabel
            text={info.solfege}
            octavePosition={info.octavePosition}
            className="text-sm font-semibold text-sky-300"
          />
          <span className="font-mono text-[11px] text-slate-400" data-testid="target-note-midi">
            MIDI {info.midi}
          </span>
        </div>
      ) : (
        <span className="text-slate-500">No target note selected</span>
      )}
    </div>
  )
}
