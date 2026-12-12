import { ArrowRight, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { midiToNoteName } from '../../engines/music/midi'
import {
  checkIntervalAnswer,
  generateIntervalQuestion,
  INTERVAL_DEFINITIONS,
  type IntervalDirectionMode,
  type IntervalQuestion,
} from '../../engines/training/EarTrainingEngine'
import { audioEngine, pianoController } from '../../runtime/pianoRuntime'
import { useEarTrainingStore } from '../../stores/useEarTrainingStore'
import { SegmentedControl } from '../ui/SegmentedControl'

const DIRECTION_OPTIONS = [
  { value: 'ascending', label: 'Ascending' },
  { value: 'descending', label: 'Descending' },
  { value: 'mixed', label: 'Mixed' },
] as const satisfies readonly { value: IntervalDirectionMode; label: string }[]

/** Interval ear-training exercise (Phase 4.8). */
export function IntervalTraining() {
  const stats = useEarTrainingStore((state) => state.stats)
  const recordIntervalAttempt = useEarTrainingStore((state) => state.recordIntervalAttempt)

  const [directionMode, setDirectionMode] = useState<IntervalDirectionMode>('ascending')
  const [question, setQuestion] = useState<IntervalQuestion>(() =>
    generateIntervalQuestion({ directionMode: 'ascending' }),
  )
  const [selectedSemitones, setSelectedSemitones] = useState<number | null>(null)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const clearScheduled = () => {
    for (const id of timersRef.current) clearTimeout(id)
    timersRef.current = []
    pianoController.releaseSource('training:interval')
  }

  useEffect(() => clearScheduled, [])

  const playQuestion = async (q: IntervalQuestion) => {
    clearScheduled()
    if (!audioEngine.isReady()) {
      await audioEngine.initialize()
    }
    pianoController.noteOn(q.rootMidi, 'training:interval', 0.8)
    timersRef.current.push(
      setTimeout(() => {
        pianoController.noteOff(q.rootMidi, 'training:interval')
        pianoController.noteOn(q.targetMidi, 'training:interval', 0.8)
      }, 550),
      setTimeout(() => {
        pianoController.noteOff(q.targetMidi, 'training:interval')
      }, 1250),
    )
  }

  const handleDirectionChange = (mode: IntervalDirectionMode) => {
    clearScheduled()
    setDirectionMode(mode)
    setSelectedSemitones(null)
    setQuestion(generateIntervalQuestion({ directionMode: mode }))
  }

  const handleNext = () => {
    clearScheduled()
    const next = generateIntervalQuestion({ directionMode })
    setQuestion(next)
    setSelectedSemitones(null)
    void playQuestion(next)
  }

  const handleSelect = (semitones: number) => {
    if (selectedSemitones !== null) return
    setSelectedSemitones(semitones)
    recordIntervalAttempt(checkIntervalAnswer(question, semitones))
  }

  const answered = selectedSemitones !== null
  const isCorrect = answered && checkIntervalAnswer(question, selectedSemitones)
  const accuracy =
    stats.intervalTotal > 0 ? Math.round((stats.intervalCorrect / stats.intervalTotal) * 100) : 0

  return (
    <div className="space-y-4" data-testid="interval-training">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl<IntervalDirectionMode>
          label="Interval direction"
          value={directionMode}
          options={DIRECTION_OPTIONS}
          onChange={handleDirectionChange}
        />
        <span className="font-mono text-xs text-slate-400" data-testid="interval-score">
          Score: {stats.intervalCorrect}/{stats.intervalTotal} ({accuracy}%)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void playQuestion(question)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
        >
          <Volume2 className="size-4" aria-hidden />
          <span>Play interval</span>
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-700"
        >
          <span>Next interval</span>
          <ArrowRight className="size-3.5" aria-hidden />
        </button>
        <span className="ml-auto text-xs text-slate-400">
          Direction: <strong className="text-slate-200">{question.direction}</strong>
        </span>
      </div>

      {answered && (
        <div
          role="status"
          data-testid="interval-feedback"
          className={`rounded-lg px-3 py-2 text-xs font-medium ring-1 ${
            isCorrect
              ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/30'
              : 'bg-rose-500/15 text-rose-200 ring-rose-500/30'
          }`}
        >
          {isCorrect ? 'Correct!' : 'Not quite.'} {midiToNoteName(question.rootMidi)} →{' '}
          {midiToNoteName(question.targetMidi)} is <strong>{question.intervalName}</strong>.
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {INTERVAL_DEFINITIONS.map((def) => {
          const isPicked = selectedSemitones === def.semitones
          const isRight = def.semitones === question.semitones
          let style = 'bg-slate-800/80 text-slate-200 ring-white/10 hover:bg-slate-700'
          if (answered && isRight) {
            style = 'bg-emerald-500/25 text-emerald-100 ring-emerald-400'
          } else if (answered && isPicked && !isRight) {
            style = 'bg-rose-500/25 text-rose-100 ring-rose-400'
          }

          return (
            <button
              key={def.semitones}
              type="button"
              onClick={() => handleSelect(def.semitones)}
              disabled={answered}
              className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium ring-1 transition-colors disabled:cursor-default ${style}`}
            >
              <span>{def.name}</span>
              <span className="font-mono text-[10px] opacity-70">{def.shortName}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
