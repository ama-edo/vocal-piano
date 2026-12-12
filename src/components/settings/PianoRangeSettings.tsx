import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { DEFAULT_PIANO_RANGE_CONFIG } from '../../services/settingsStorage'
import { usePianoStore } from '../../stores/usePianoStore'
import type { PianoRangeConfig } from '../../types/settings'
import { MAX_END_OCTAVE, MIN_START_OCTAVE } from '../../utils/pianoLayout'
import { OctaveRangeSelector } from './OctaveRangeSelector'

/**
 * Visible piano octave range settings (Phase 3.3).
 * Allows shifting the window, selecting lowest/highest octaves (C1–C8),
 * validating invalid ranges, and resetting to the default C3–C6 range.
 */
export function PianoRangeSettings() {
  const startOctave = usePianoStore((state) => state.startOctave)
  const octaveCount = usePianoStore((state) => state.octaveCount)
  const setPianoRange = usePianoStore((state) => state.setPianoRange)
  const shiftOctave = usePianoStore((state) => state.shiftOctave)
  const resetPianoRange = usePianoStore((state) => state.resetPianoRange)

  const [validationError, setValidationError] = useState<string | null>(null)

  const endOctave = startOctave + octaveCount
  const isDefault =
    startOctave === DEFAULT_PIANO_RANGE_CONFIG.startOctave &&
    endOctave === DEFAULT_PIANO_RANGE_CONFIG.endOctave

  const buttonClass =
    'rounded-md p-1.5 text-slate-300 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30'

  const handleRangeChange = (nextRange: PianoRangeConfig) => {
    const accepted = setPianoRange(nextRange)
    if (!accepted) {
      setValidationError('Highest octave must be higher than lowest octave.')
      return
    }
    setValidationError(null)
  }

  const handleShift = (delta: number) => {
    setValidationError(null)
    shiftOctave(delta)
  }

  const handleReset = () => {
    setValidationError(null)
    resetPianoRange()
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm text-slate-300">
        <span>Range</span>
        <div className="flex items-center rounded-lg bg-slate-800 ring-1 ring-white/10">
          <button
            type="button"
            className={buttonClass}
            onClick={() => handleShift(-1)}
            disabled={startOctave <= MIN_START_OCTAVE}
            aria-label="Shift range down one octave"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <span className="min-w-16 text-center font-mono text-xs sm:text-sm" data-testid="range-label">
            C{startOctave}–C{endOctave}
          </span>
          <button
            type="button"
            className={buttonClass}
            onClick={() => handleShift(1)}
            disabled={endOctave >= MAX_END_OCTAVE}
            aria-label="Shift range up one octave"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>

        <OctaveRangeSelector
          startOctave={startOctave}
          endOctave={endOctave}
          onChange={handleRangeChange}
        />

        <button
          type="button"
          onClick={handleReset}
          disabled={isDefault}
          aria-label="Reset piano range"
          title="Reset range to C3–C6"
          className={buttonClass}
        >
          <RotateCcw className="size-3.5" aria-hidden />
        </button>
      </div>

      {validationError && (
        <p role="alert" className="text-xs text-rose-300">
          {validationError}
        </p>
      )}
    </div>
  )
}
