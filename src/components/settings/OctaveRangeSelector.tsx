import { useId } from 'react'
import type { PianoRangeConfig } from '../../types/settings'
import { MAX_END_OCTAVE, MIN_START_OCTAVE } from '../../utils/pianoLayout'

export interface OctaveRangeSelectorProps {
  startOctave: number
  endOctave: number
  onChange(range: PianoRangeConfig): void
}

const LOWEST_OPTIONS = Array.from(
  { length: MAX_END_OCTAVE - MIN_START_OCTAVE },
  (_, index) => MIN_START_OCTAVE + index,
) // C1..C7

const HIGHEST_OPTIONS = Array.from(
  { length: MAX_END_OCTAVE - MIN_START_OCTAVE },
  (_, index) => MIN_START_OCTAVE + 1 + index,
) // C2..C8

/** Controlled selector for the lowest and highest visible piano octaves (C1–C8). */
export function OctaveRangeSelector({
  startOctave,
  endOctave,
  onChange,
}: OctaveRangeSelectorProps) {
  const lowestId = useId()
  const highestId = useId()

  return (
    <div className="flex items-center gap-2 text-sm text-slate-300">
      <label htmlFor={lowestId} className="sr-only">
        Lowest octave
      </label>
      <select
        id={lowestId}
        aria-label="Lowest octave"
        value={startOctave}
        onChange={(event) =>
          onChange({ startOctave: Number(event.target.value), endOctave })
        }
        className="rounded-lg bg-slate-800 px-2 py-1.5 font-mono text-sm ring-1 ring-white/10"
      >
        {LOWEST_OPTIONS.map((octave) => (
          <option key={octave} value={octave}>
            C{octave}
          </option>
        ))}
      </select>

      <span className="text-slate-500" aria-hidden>
        –
      </span>

      <label htmlFor={highestId} className="sr-only">
        Highest octave
      </label>
      <select
        id={highestId}
        aria-label="Highest octave"
        value={endOctave}
        onChange={(event) =>
          onChange({ startOctave, endOctave: Number(event.target.value) })
        }
        className="rounded-lg bg-slate-800 px-2 py-1.5 font-mono text-sm ring-1 ring-white/10"
      >
        {HIGHEST_OPTIONS.map((octave) => (
          <option key={octave} value={octave}>
            C{octave}
          </option>
        ))}
      </select>
    </div>
  )
}
