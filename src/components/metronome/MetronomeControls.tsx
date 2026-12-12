import { Minus, Play, Plus, Square, Volume2 } from 'lucide-react'
import { useId } from 'react'
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine'
import { metronomeEngine } from '../../runtime/pianoRuntime'
import type { BeatUnit } from '../../types/song'
import { MAX_TEMPO_BPM, MIN_TEMPO_BPM } from '../../types/song'

const TIME_SIGNATURES: readonly { label: string; beatsPerMeasure: number; beatUnit: BeatUnit }[] = [
  { label: '2/4', beatsPerMeasure: 2, beatUnit: 4 },
  { label: '3/4', beatsPerMeasure: 3, beatUnit: 4 },
  { label: '4/4', beatsPerMeasure: 4, beatUnit: 4 },
  { label: '6/8', beatsPerMeasure: 6, beatUnit: 8 },
]

/**
 * Interactive metronome bar (Phase 4.5).
 * Provides Start/Stop, beat indicator dots, BPM & time signature controls,
 * metronome volume, count-in toggle, and song-playback sync toggle.
 */
export function MetronomeControls() {
  const state = useMetronomeEngine()
  const bpmId = useId()
  const meterId = useId()
  const volumeId = useId()

  const meterValue = `${state.timeSignature.beatsPerMeasure}/${state.timeSignature.beatUnit}`
  const volumePercent = Math.round(state.volume * 100)

  const handleToggle = () => {
    if (state.isRunning) {
      metronomeEngine.stop()
    } else {
      void metronomeEngine.start()
    }
  }

  return (
    <section
      aria-label="Metronome controls"
      data-testid="metronome-controls"
      className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-xl bg-slate-900/75 px-4 py-2.5 text-xs text-slate-200 ring-1 ring-white/10"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={state.isRunning ? 'Stop metronome' : 'Start metronome'}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors ${
          state.isRunning
            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
        }`}
      >
        {state.isRunning ? (
          <>
            <Square className="size-3" aria-hidden />
            <span>Stop</span>
          </>
        ) : (
          <>
            <Play className="size-3.5" aria-hidden />
            <span>Metronome</span>
          </>
        )}
      </button>

      {/* Beat indicator dots */}
      <div
        className="flex items-center gap-1.5"
        role="status"
        aria-label={`Beat ${state.currentBeat} of ${state.timeSignature.beatsPerMeasure}`}
        data-testid="metronome-beats"
      >
        {Array.from({ length: state.timeSignature.beatsPerMeasure }, (_, index) => {
          const beatNum = index + 1
          const active = state.currentBeat === beatNum
          const accent = beatNum === 1
          return (
            <span
              key={beatNum}
              data-beat={beatNum}
              data-active={active || undefined}
              className={`size-2.5 rounded-full transition-transform ${
                active
                  ? accent
                    ? 'scale-125 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                    : 'scale-125 bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.8)]'
                  : accent
                    ? 'bg-slate-600 ring-1 ring-amber-400/40'
                    : 'bg-slate-700'
              }`}
            />
          )
        })}
      </div>

      {/* BPM control */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => metronomeEngine.setBpm(state.bpm - 5)}
          disabled={state.bpm <= MIN_TEMPO_BPM}
          aria-label="Decrease BPM"
          className="rounded bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
        >
          <Minus className="size-3.5" aria-hidden />
        </button>
        <label htmlFor={bpmId} className="sr-only">
          Metronome BPM
        </label>
        <input
          id={bpmId}
          type="number"
          min={MIN_TEMPO_BPM}
          max={MAX_TEMPO_BPM}
          value={state.bpm}
          onChange={(event) => metronomeEngine.setBpm(Number(event.target.value))}
          className="w-14 rounded bg-slate-800 px-1.5 py-1 text-center font-mono ring-1 ring-white/10"
        />
        <span className="text-slate-400">BPM</span>
        <button
          type="button"
          onClick={() => metronomeEngine.setBpm(state.bpm + 5)}
          disabled={state.bpm >= MAX_TEMPO_BPM}
          aria-label="Increase BPM"
          className="rounded bg-slate-800 p-1 text-slate-300 hover:bg-slate-700 disabled:opacity-30"
        >
          <Plus className="size-3.5" aria-hidden />
        </button>
      </div>

      {/* Time signature */}
      <div className="flex items-center gap-1.5">
        <label htmlFor={meterId} className="text-slate-400">
          Meter
        </label>
        <select
          id={meterId}
          aria-label="Metronome time signature"
          value={meterValue}
          onChange={(event) => {
            const match = TIME_SIGNATURES.find((ts) => ts.label === event.target.value)
            if (match) {
              metronomeEngine.setTimeSignature({
                beatsPerMeasure: match.beatsPerMeasure,
                beatUnit: match.beatUnit,
              })
            }
          }}
          className="rounded bg-slate-800 px-2 py-1 font-mono ring-1 ring-white/10"
        >
          {TIME_SIGNATURES.map((ts) => (
            <option key={ts.label} value={ts.label}>
              {ts.label}
            </option>
          ))}
        </select>
      </div>

      {/* Volume */}
      <div className="flex items-center gap-2">
        <label htmlFor={volumeId} className="flex items-center gap-1 text-slate-400">
          <Volume2 className="size-3.5" aria-hidden />
          <span className="sr-only">Metronome volume</span>
        </label>
        <input
          id={volumeId}
          type="range"
          min={0}
          max={100}
          step={5}
          value={volumePercent}
          onChange={(event) => metronomeEngine.setVolume(Number(event.target.value) / 100)}
          className="w-20 accent-sky-400"
        />
        <span className="w-8 text-right font-mono text-slate-400">{volumePercent}%</span>
      </div>

      {/* Count-in & playback sync toggles */}
      <div className="flex items-center gap-3">
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={state.countInEnabled}
            onChange={(event) => metronomeEngine.setCountInEnabled(event.target.checked)}
            className="size-3.5 accent-sky-400"
          />
          <span>Count-in</span>
        </label>
        <label className="flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={state.syncWithPlayback}
            onChange={(event) => metronomeEngine.setSyncWithPlayback(event.target.checked)}
            className="size-3.5 accent-sky-400"
          />
          <span>Sync song</span>
        </label>
      </div>
    </section>
  )
}
