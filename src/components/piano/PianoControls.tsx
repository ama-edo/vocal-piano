import { Volume1, Volume2, VolumeX } from 'lucide-react'
import { useId } from 'react'
import { usePianoStore } from '../../stores/usePianoStore'
import { PianoRangeSettings } from '../settings/PianoRangeSettings'
import { PianoStatus } from './PianoStatus'

function VolumeIcon({ volume }: { volume: number }) {
  if (volume === 0) return <VolumeX className="size-5" aria-hidden />
  if (volume < 0.5) return <Volume1 className="size-5" aria-hidden />
  return <Volume2 className="size-5" aria-hidden />
}

export function PianoControls() {
  const volume = usePianoStore((state) => state.volume)
  const setVolume = usePianoStore((state) => state.setVolume)
  const volumeId = useId()

  const percent = Math.round(volume * 100)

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

      <PianoRangeSettings />

      <PianoStatus />
    </div>
  )
}
