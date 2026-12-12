import { useMemo } from 'react'
import type { PianoNoteEvent } from '../../types/recording'

export interface RecordingTimelineProps {
  events: readonly PianoNoteEvent[]
  durationMs: number
  currentTimeMs: number
  targetEventIds?: ReadonlySet<string>
  onSeek?(timeMs: number): void
}

/**
 * Compact piano-roll event overview with live playhead and click-to-seek.
 * Highlights target melody notes in sky blue and accompaniment notes in slate.
 */
export function RecordingTimeline({
  events,
  durationMs,
  currentTimeMs,
  targetEventIds,
  onSeek,
}: RecordingTimelineProps) {
  const { minMidi, span } = useMemo(() => {
    if (events.length === 0) return { minMidi: 60, span: 12 }
    let min = 127
    let max = 0
    for (const ev of events) {
      if (ev.midi < min) min = ev.midi
      if (ev.midi > max) max = ev.midi
    }
    return { minMidi: min, span: Math.max(12, max - min + 2) }
  }, [events])

  const safeDuration = Math.max(durationMs, 1)
  const playheadPercent = Math.min(100, Math.max(0, (currentTimeMs / safeDuration) * 100))

  return (
    <div
      data-testid="recording-timeline"
      className="relative h-16 w-full cursor-pointer overflow-hidden rounded-lg bg-slate-950/90 ring-1 ring-white/10"
      onClick={(event) => {
        if (!onSeek || durationMs <= 0) return
        const rect = event.currentTarget.getBoundingClientRect()
        const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
        onSeek(ratio * durationMs)
      }}
    >
      {events.map((ev) => {
        const left = (ev.startTimeMs / safeDuration) * 100
        const width = Math.max(1, (ev.durationMs / safeDuration) * 100)
        const bottom = ((ev.midi - minMidi) / span) * 82 + 6
        const isTarget = targetEventIds?.has(ev.id) ?? false
        return (
          <span
            key={ev.id}
            style={{ left: `${left}%`, width: `${width}%`, bottom: `${bottom}%` }}
            className={`absolute h-1.5 rounded-xs ${
              isTarget ? 'bg-sky-400' : 'bg-slate-500/75'
            }`}
          />
        )
      })}

      {/* Live playhead */}
      <span
        style={{ left: `${playheadPercent}%` }}
        className="pointer-events-none absolute top-0 h-full w-0.5 bg-amber-400"
      />
    </div>
  )
}
