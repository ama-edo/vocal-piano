import { ChevronLeft, ChevronRight, Volume1, Volume2, VolumeX } from 'lucide-react'
import { useId } from 'react'
import { usePianoStore } from '../../stores/usePianoStore'
import {
  MAX_END_OCTAVE,
  MAX_OCTAVE_COUNT,
  MIN_START_OCTAVE,
} from '../../utils/pianoLayout'
import { PianoStatus } from './PianoStatus'

const OCTAVE_COUNT_OPTIONS = Array.from({ length: MAX_OCTAVE_COUNT }, (_, index) => index + 1)

function VolumeIcon({ volume }: { volume: number }) {
  if (volume === 0) return <VolumeX className="size-5" aria-hidden />
  if (volume < 0.5) return <Volume1 className="size-5" aria-hidden />
  return <Volume2 className="size-5" aria-hidden />
}

export function PianoControls() {
  const volume = usePianoStore((state) => state.volume)
  const startOctave = usePianoStore((state) => state.startOctave)
  const octaveCount = usePianoStore((state) => state.octaveCount)
  const setVolume = usePianoStore((state) => state.setVolume)
  const setOctaveCount = usePianoStore((state) => state.setOctaveCount)
  const shiftOctave = usePianoStore((state) => state.shiftOctave)
  const volumeId = useId()
  const octaveCountId = useId()

  const endOctave = startOctave + octaveCount
  const percent = Math.round(volume * 100)
  const buttonClass =
    'rounded-md p-1.5 text-slate-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30'

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 rounded-xl bg-slate-900/60 px-4 py-3 ring-1 ring-white/10">
      <div className="flex items-center gap-3">
        <label htmlFor={volumeId} className="flex items-center gap-2 text-sm text-slate-300">
          <VolumeIcon volume={volume} />
          <span>Volume</span>
        </label>
        <input
          id={volumeId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent}
          onChange={(event) => setVolume(Number(event.target.value) / 100)}
          className="w-32 accent-sky-400 sm:w-40"
          aria-valuetext={`${percent}%`}
        />
        <span className="w-10 text-right font-mono text-sm text-slate-400">{percent}%</span>
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-300">
        <span>Range</span>
        <div className="flex items-center rounded-lg bg-slate-800 ring-1 ring-white/10">
          <button
            type="button"
            className={buttonClass}
            onClick={() => shiftOctave(-1)}
            disabled={startOctave <= MIN_START_OCTAVE}
            aria-label="Shift range down one octave"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <span className="min-w-20 text-center font-mono" data-testid="range-label">
            C{startOctave}–C{endOctave}
          </span>
          <button
            type="button"
            className={buttonClass}
            onClick={() => shiftOctave(1)}
            disabled={endOctave >= MAX_END_OCTAVE}
            aria-label="Shift range up one octave"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
        <label htmlFor={octaveCountId} className="sr-only">
          Number of octaves
        </label>
        <select
          id={octaveCountId}
          value={octaveCount}
          onChange={(event) => setOctaveCount(Number(event.target.value))}
          className="rounded-lg bg-slate-800 px-2 py-1.5 ring-1 ring-white/10"
        >
          {OCTAVE_COUNT_OPTIONS.map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'octave' : 'octaves'}
            </option>
          ))}
        </select>
      </div>

      <PianoStatus />
    </div>
  )
}
