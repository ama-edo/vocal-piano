import { ArrowRight, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { midiToNoteName } from '../../engines/music/midi'
import {
  checkChordAnswer,
  CHORD_DEFINITIONS,
  generateChordQuestion,
  type ChordQuality,
  type ChordQuestion,
} from '../../engines/training/EarTrainingEngine'
import { audioEngine, pianoController } from '../../runtime/pianoRuntime'
import { useEarTrainingStore } from '../../stores/useEarTrainingStore'

/** Chord quality ear-training exercise (Phase 4.8). */
export function ChordTraining() {
  const stats = useEarTrainingStore((state) => state.stats)
  const recordChordAttempt = useEarTrainingStore((state) => state.recordChordAttempt)

  const [question, setQuestion] = useState<ChordQuestion>(() => generateChordQuestion())
  const [selectedQuality, setSelectedQuality] = useState<ChordQuality | null>(null)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const clearScheduled = () => {
    for (const id of timersRef.current) clearTimeout(id)
    timersRef.current = []
    pianoController.releaseSource('training:chord')
  }

  useEffect(() => clearScheduled, [])

  const playChord = async (q: ChordQuestion, arpeggiate: boolean) => {
    clearScheduled()
    if (!audioEngine.isReady()) {
      await audioEngine.initialize()
    }
    if (!arpeggiate) {
      for (const midi of q.midis) {
        pianoController.noteOn(midi, 'training:chord', 0.75)
      }
      timersRef.current.push(
        setTimeout(() => {
          pianoController.releaseSource('training:chord')
        }, 1100),
      )
    } else {
      q.midis.forEach((midi, idx) => {
        timersRef.current.push(
          setTimeout(() => {
            pianoController.noteOn(midi, 'training:chord', 0.75)
          }, idx * 280),
        )
      })
      timersRef.current.push(
        setTimeout(() => {
          pianoController.releaseSource('training:chord')
        }, 1400),
      )
    }
  }

  const handleNext = () => {
    clearScheduled()
    const next = generateChordQuestion()
    setQuestion(next)
    setSelectedQuality(null)
    void playChord(next, false)
  }

  const handleSelect = (quality: ChordQuality) => {
    if (selectedQuality !== null) return
    setSelectedQuality(quality)
    recordChordAttempt(checkChordAnswer(question, quality))
  }

  const answered = selectedQuality !== null
  const isCorrect = answered && checkChordAnswer(question, selectedQuality)
  const accuracy =
    stats.chordTotal > 0 ? Math.round((stats.chordCorrect / stats.chordTotal) * 100) : 0

  return (
    <div className="space-y-4" data-testid="chord-training">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void playChord(question, false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Volume2 className="size-4" aria-hidden />
            <span>Play chord</span>
          </button>
          <button
            type="button"
            onClick={() => void playChord(question, true)}
            className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-700"
          >
            Arpeggio
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-700"
          >
            <span>Next chord</span>
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </div>

        <span className="font-mono text-xs text-slate-400" data-testid="chord-score">
          Score: {stats.chordCorrect}/{stats.chordTotal} ({accuracy}%)
        </span>
      </div>

      {answered && (
        <div
          role="status"
          data-testid="chord-feedback"
          className={`rounded-lg px-3 py-2 text-xs font-medium ring-1 ${
            isCorrect
              ? 'bg-emerald-500/15 text-emerald-200 ring-emerald-500/30'
              : 'bg-rose-500/15 text-rose-200 ring-rose-500/30'
          }`}
        >
          {isCorrect ? 'Correct!' : 'Not quite.'}{' '}
          {question.midis.map((m) => midiToNoteName(m)).join(' – ')} is a{' '}
          <strong>{question.chordName}</strong> triad.
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {CHORD_DEFINITIONS.map((def) => {
          const isPicked = selectedQuality === def.quality
          const isRight = def.quality === question.quality
          let style = 'bg-slate-800/80 text-slate-200 ring-white/10 hover:bg-slate-700'
          if (answered && isRight) {
            style = 'bg-emerald-500/25 text-emerald-100 ring-emerald-400'
          } else if (answered && isPicked && !isRight) {
            style = 'bg-rose-500/25 text-rose-100 ring-rose-400'
          }

          return (
            <button
              key={def.quality}
              type="button"
              onClick={() => handleSelect(def.quality)}
              disabled={answered}
              className={`rounded-lg px-3 py-3 text-sm font-semibold ring-1 transition-colors disabled:cursor-default ${style}`}
            >
              {def.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}
