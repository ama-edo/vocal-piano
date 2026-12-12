import { Pause, Play, Square } from 'lucide-react'
import { useEffect, useId, useMemo, useRef } from 'react'
import { getPianoKeyMusicInfo, resolveKey } from '../../engines/music/key'
import { useMetronomeEngine } from '../../hooks/useMetronomeEngine'
import { usePlaybackEngine } from '../../hooks/usePlaybackEngine'
import { metronomeEngine, playbackEngine } from '../../runtime/pianoRuntime'
import { useSongStore } from '../../stores/useSongStore'
import type { Song } from '../../types/song'
import { VOICE_PART_LABELS } from '../../types/song'

export interface SongPlaybackControlsProps {
  song: Song
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5] as const

/**
 * Melody & SATB playback controls (Phase 4.4).
 * Displays play/pause/resume/stop, seek bar, speed control, active mode
 * (Combined SATB vs Solo), and currently sounding notes.
 */
export function SongPlaybackControls({ song }: SongPlaybackControlsProps) {
  const soloPartId = useSongStore((state) => state.soloPartId)
  const snapshot = usePlaybackEngine()
  const metronome = useMetronomeEngine()
  const speedId = useId()
  const seekId = useId()
  const lastSyncedBeatRef = useRef<number>(-1)

  // Keep PlaybackEngine synchronized with the active song & solo selection.
  useEffect(() => {
    playbackEngine.load(song, { soloPartId })
  }, [song, soloPartId])

  // Sync metronome clicks in lockstep with PlaybackEngine when sync is enabled.
  useEffect(() => {
    if (snapshot.status !== 'playing' || !metronome.syncWithPlayback) {
      lastSyncedBeatRef.current = -1
      metronomeEngine.clearSyncedBeat()
      return
    }
    const wholeBeat = Math.floor(snapshot.currentBeat)
    if (wholeBeat !== lastSyncedBeatRef.current && snapshot.currentBeat < snapshot.totalBeats) {
      lastSyncedBeatRef.current = wholeBeat
      const beatInMeasure = (wholeBeat % song.timeSignature.beatsPerMeasure) + 1
      metronomeEngine.triggerSyncedBeat(beatInMeasure, song.timeSignature)
    }
  }, [
    snapshot.status,
    snapshot.currentBeat,
    snapshot.totalBeats,
    metronome.syncWithPlayback,
    song.timeSignature,
  ])

  // Stop cleanly if the user closes the editor.
  useEffect(() => {
    return () => {
      playbackEngine.stop()
      metronomeEngine.clearSyncedBeat()
    }
  }, [])

  const resolvedKey = useMemo(() => resolveKey(song.keyConfig), [song.keyConfig])

  const soloPart = soloPartId ? song.parts.find((p) => p.id === soloPartId) ?? null : null
  const modeLabel = soloPart
    ? `Solo: ${soloPart.label ?? VOICE_PART_LABELS[soloPart.name]}`
    : 'Combined SATB'

  const soundingLabels = useMemo(() => {
    const seen = new Set<number>()
    const labels: string[] = []
    for (const event of snapshot.activeEvents) {
      if (seen.has(event.midi)) continue
      seen.add(event.midi)
      const info = getPianoKeyMusicInfo(event.midi, resolvedKey)
      labels.push(`${info.noteName} (${info.solfege})`)
    }
    return labels
  }, [snapshot.activeEvents, resolvedKey])

  const hasPlayableNotes = snapshot.totalBeats > 0
  const currentMeasure = Math.floor(snapshot.currentBeat / song.timeSignature.beatsPerMeasure) + 1

  const handlePlayPause = async () => {
    if (metronome.isCountingIn) {
      metronomeEngine.stop()
      return
    }
    if (snapshot.status === 'playing') {
      playbackEngine.pause()
    } else if (snapshot.status === 'paused') {
      await playbackEngine.resume()
    } else {
      if (metronome.countInEnabled) {
        const completed = await metronomeEngine.runCountIn(
          snapshot.effectiveBpm,
          song.timeSignature,
        )
        if (!completed) return
      }
      await playbackEngine.play()
    }
  }

  return (
    <div
      data-testid="song-playback-controls"
      className="space-y-3 rounded-xl bg-slate-800/70 p-3.5 ring-1 ring-white/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handlePlayPause()}
            disabled={!hasPlayableNotes}
            aria-label={
              metronome.isCountingIn
                ? 'Cancel count-in'
                : snapshot.status === 'playing'
                  ? 'Pause playback'
                  : snapshot.status === 'paused'
                    ? 'Resume playback'
                    : 'Play song'
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {metronome.isCountingIn ? (
              <span>Count-in {metronome.currentBeat}…</span>
            ) : snapshot.status === 'playing' ? (
              <>
                <Pause className="size-3.5" aria-hidden />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" aria-hidden />
                <span>{snapshot.status === 'paused' ? 'Resume' : 'Play'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              metronomeEngine.stop()
              playbackEngine.stop()
            }}
            disabled={snapshot.status === 'stopped' && snapshot.currentBeat === 0 && !metronome.isCountingIn}
            aria-label="Stop playback"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Square className="size-3" aria-hidden />
            <span>Stop</span>
          </button>

          <span
            data-testid="playback-mode"
            className="rounded-md bg-slate-900/80 px-2 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-white/5"
          >
            {modeLabel}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <label htmlFor={speedId} className="text-slate-400">
            Speed
          </label>
          <select
            id={speedId}
            aria-label="Playback speed"
            value={snapshot.speedMultiplier}
            onChange={(event) => playbackEngine.setSpeed(Number(event.target.value))}
            className="rounded-md bg-slate-900 px-2 py-1 font-mono text-xs ring-1 ring-white/10"
          >
            {SPEED_OPTIONS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}x
              </option>
            ))}
          </select>
          <span className="font-mono text-[11px] text-slate-400" data-testid="effective-bpm">
            {snapshot.effectiveBpm} BPM
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor={seekId} className="sr-only">
          Playback position
        </label>
        <input
          id={seekId}
          type="range"
          min={0}
          max={Math.max(snapshot.totalBeats, 0.25)}
          step={0.25}
          value={snapshot.currentBeat}
          disabled={!hasPlayableNotes}
          onChange={(event) => playbackEngine.seek(Number(event.target.value))}
          className="flex-1 accent-sky-400"
        />
        <span className="min-w-28 text-right font-mono text-[11px] text-slate-400" data-testid="playback-position">
          Bar {currentMeasure} · {snapshot.currentBeat.toFixed(1)}/{snapshot.totalBeats.toFixed(1)}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">Now playing:</span>
        <span className="font-mono text-sky-300" data-testid="now-playing-notes">
          {soundingLabels.length > 0 ? soundingLabels.join(' · ') : '—'}
        </span>
      </div>
    </div>
  )
}
