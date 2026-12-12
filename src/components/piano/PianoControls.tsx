import { Circle, Mic, Timer, Volume1, Volume2, VolumeX } from 'lucide-react'
import { useId, useState } from 'react'
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine'
import { usePianoRecording } from '../../hooks/useRecordingEngine'
import { useVocalPitchEngine } from '../../hooks/useVocalPitchEngine'
import { usePianoStore } from '../../stores/usePianoStore'
import { MetronomeControls } from '../metronome/MetronomeControls'
import { RecordingControls } from '../recording/RecordingControls'
import { PianoRangeSettings } from '../settings/PianoRangeSettings'
import { VocalPitchMonitor } from '../vocal/VocalPitchMonitor'
import { PianoStatus } from './PianoStatus'

function VolumeIcon({ volume }: { volume: number }) {
  if (volume === 0) return <VolumeX className="size-5" aria-hidden />
  if (volume < 0.5) return <Volume1 className="size-5" aria-hidden />
  return <Volume2 className="size-5" aria-hidden />
}

export function PianoControls() {
  const volume = usePianoStore((state) => state.volume)
  const setVolume = usePianoStore((state) => state.setVolume)
  const metronome = useMetronomeEngine()
  const vocal = useVocalPitchEngine()
  const recording = usePianoRecording()
  const [showMetronome, setShowMetronome] = useState(false)
  const [showVocalMonitor, setShowVocalMonitor] = useState(false)
  const [showRecorder, setShowRecorder] = useState(false)
  const volumeId = useId()

  const percent = Math.round(volume * 100)

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-2">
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

        <button
          type="button"
          onClick={() => setShowMetronome((open) => !open)}
          aria-expanded={showMetronome}
          aria-label="Toggle metronome"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            metronome.isRunning
              ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40'
              : showMetronome
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                : 'bg-slate-800 text-slate-300 ring-1 ring-white/10 hover:bg-slate-700'
          }`}
        >
          <Timer className="size-4" aria-hidden />
          <span>{metronome.bpm} BPM</span>
        </button>

        <button
          type="button"
          onClick={() => setShowVocalMonitor((open) => !open)}
          aria-expanded={showVocalMonitor}
          aria-label="Toggle vocal pitch monitor"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            vocal.status === 'listening'
              ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40'
              : showVocalMonitor
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                : 'bg-slate-800 text-slate-300 ring-1 ring-white/10 hover:bg-slate-700'
          }`}
        >
          <Mic className="size-4" aria-hidden />
          <span>Pitch</span>
        </button>

        <button
          type="button"
          onClick={() => setShowRecorder((open) => !open)}
          aria-expanded={showRecorder}
          aria-label="Toggle piano recorder"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
            recording.status === 'recording'
              ? 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/60'
              : showRecorder
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                : 'bg-slate-800 text-slate-300 ring-1 ring-white/10 hover:bg-slate-700'
          }`}
        >
          <Circle className="size-3.5 fill-current" aria-hidden />
          <span>Rec</span>
        </button>

        <PianoStatus />
      </div>

      {showMetronome && <MetronomeControls />}
      {showVocalMonitor && <VocalPitchMonitor />}
      {showRecorder && <RecordingControls />}
    </div>
  )
}
