import { Headphones, RotateCcw, X } from 'lucide-react'
import { useState } from 'react'
import { useEarTrainingStore } from '../../stores/useEarTrainingStore'
import { SegmentedControl } from '../ui/SegmentedControl'
import { ChordTraining } from './ChordTraining'
import { IntervalTraining } from './IntervalTraining'

export interface EarTrainingModalProps {
  onClose?: () => void
}

type TrainingTab = 'intervals' | 'chords'

const TAB_OPTIONS = [
  { value: 'intervals', label: 'Interval Training' },
  { value: 'chords', label: 'Chord Training' },
] as const satisfies readonly { value: TrainingTab; label: string }[]

/** Tabbed ear-training modal combining IntervalTraining and ChordTraining (Phase 4.8). */
export function EarTrainingModal({ onClose }: EarTrainingModalProps) {
  const [tab, setTab] = useState<TrainingTab>('intervals')
  const stats = useEarTrainingStore((state) => state.stats)
  const resetStats = useEarTrainingStore((state) => state.resetStats)

  const hasAttempts = stats.intervalTotal + stats.chordTotal > 0

  return (
    <div className="flex max-h-[88dvh] w-full max-w-xl flex-col rounded-2xl bg-slate-900 text-slate-100 shadow-2xl ring-1 ring-white/15">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-sky-500/15 p-1.5 text-sky-300">
            <Headphones className="size-4" aria-hidden />
          </div>
          <div>
            <h2 className="text-base font-semibold">Ear Training</h2>
            <p className="text-xs text-slate-400">
              Practice identifying musical intervals and triad chord qualities by ear.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ear training"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="space-y-4 overflow-y-auto px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SegmentedControl<TrainingTab>
            label="Ear training mode"
            value={tab}
            options={TAB_OPTIONS}
            onChange={setTab}
          />
          <span className="font-mono text-xs text-amber-300" data-testid="training-streak">
            Streak: {stats.streak} (best {stats.bestStreak})
          </span>
        </div>

        {tab === 'intervals' ? <IntervalTraining /> : <ChordTraining />}
      </div>

      <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
        <button
          type="button"
          onClick={resetStats}
          disabled={!hasAttempts}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          <span>Reset stats</span>
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Done
          </button>
        )}
      </div>
    </div>
  )
}
