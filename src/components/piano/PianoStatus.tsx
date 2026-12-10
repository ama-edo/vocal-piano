import { AlertTriangle, CheckCircle2, Loader2, VolumeX } from 'lucide-react'
import { initializeAudio } from '../../runtime/pianoRuntime'
import { usePianoStore } from '../../stores/usePianoStore'

export interface PianoStatusProps {
  /** Compact mode hides the text on small screens (header usage). */
  compact?: boolean
}

/** Shows audio initialization / sample loading state; doubles as the "enable sound" button. */
export function PianoStatus({ compact = false }: PianoStatusProps) {
  const status = usePianoStore((state) => state.audioStatus)
  const error = usePianoStore((state) => state.audioError)

  const labelClass = compact ? 'hidden sm:inline' : ''
  const common =
    'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-colors'

  switch (status) {
    case 'idle':
      return (
        <button
          type="button"
          onClick={() => void initializeAudio()}
          className={`${common} bg-amber-400 text-slate-900 hover:bg-amber-300`}
          data-testid="audio-status"
          data-status={status}
          aria-label="Enable sound"
        >
          <VolumeX className="size-4" aria-hidden />
          <span className={labelClass}>Enable sound</span>
        </button>
      )
    case 'loading':
      return (
        <span
          role="status"
          className={`${common} bg-slate-700 text-slate-100`}
          data-testid="audio-status"
          data-status={status}
        >
          <Loader2 className="size-4 animate-spin" aria-hidden />
          <span className={labelClass}>Loading piano…</span>
        </span>
      )
    case 'ready':
      return (
        <span
          role="status"
          className={`${common} bg-emerald-500/15 text-emerald-300`}
          data-testid="audio-status"
          data-status={status}
        >
          <CheckCircle2 className="size-4" aria-hidden />
          <span className={labelClass}>Sound ready</span>
        </span>
      )
    case 'error':
      return (
        <button
          type="button"
          onClick={() => void initializeAudio()}
          className={`${common} bg-rose-500/20 text-rose-200 hover:bg-rose-500/30`}
          title={error ?? undefined}
          data-testid="audio-status"
          data-status={status}
          aria-label="Audio failed to load. Retry"
        >
          <AlertTriangle className="size-4" aria-hidden />
          <span className={labelClass}>Load failed · Retry</span>
        </button>
      )
  }
}
