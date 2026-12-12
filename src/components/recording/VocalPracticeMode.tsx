import { ArrowLeft, Mic, MicOff, Pause, Play, Repeat, Square } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import { midiToNoteName } from '../../engines/music/midi'
import {
  isPolyphonicRecording,
  selectTargetEventIds,
} from '../../engines/recording/RecordingPlaybackEngine'
import { DEFAULT_PITCH_TOLERANCE_CENTS } from '../../engines/vocal/pitchFeedback'
import { useRecordingPlayback } from '../../hooks/useRecordingEngine'
import { useVocalPitchEngine } from '../../hooks/useVocalPitchEngine'
import { recordingPlaybackEngine, vocalPitchEngine } from '../../runtime/pianoRuntime'
import type { PianoRecording, TargetSequenceMode } from '../../types/recording'
import { SegmentedControl } from '../ui/SegmentedControl'
import { formatDurationMs } from '../../utils/musicFormatting'
import { VocalPitchFeedback } from '../vocal/VocalPitchFeedback'
import { RecordingTimeline } from './RecordingTimeline'
import { TargetNoteDisplay } from './TargetNoteDisplay'

export interface VocalPracticeModeProps {
  recording: PianoRecording
  onBack(): void
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5] as const

const TARGET_MODE_OPTIONS = [
  { value: 'highest', label: 'Top melody' },
  { value: 'lowest', label: 'Lowest line' },
  { value: 'custom', label: 'Custom notes' },
] as const satisfies readonly { value: TargetSequenceMode; label: string }[]

/**
 * Accompaniment playback & vocal practice view for a saved MIDI recording (Phase 4.10).
 * Supports non-destructive speed/volume/transpose/loop/seek, target sequence selection,
 * TargetNoteDisplay (via Music Theory Engine), and optional microphone pitch feedback.
 */
export function VocalPracticeMode({ recording, onBack }: VocalPracticeModeProps) {
  const playback = useRecordingPlayback()
  const vocal = useVocalPitchEngine()

  const [targetMode, setTargetMode] = useState<TargetSequenceMode>('highest')
  const [customIds, setCustomIds] = useState<Set<string>>(() => new Set())
  const [toleranceCents, setToleranceCents] = useState<number>(DEFAULT_PITCH_TOLERANCE_CENTS)

  const speedId = useId()
  const volumeId = useId()
  const transposeId = useId()
  const seekId = useId()

  const polyphonic = useMemo(() => isPolyphonicRecording(recording.events), [recording.events])
  const targetEventIds = useMemo(
    () => selectTargetEventIds(recording.events, targetMode, customIds),
    [recording.events, targetMode, customIds],
  )

  useEffect(() => {
    recordingPlaybackEngine.load(recording, targetMode, customIds)
    return () => {
      recordingPlaybackEngine.stop()
      vocalPitchEngine.stop()
    }
    // Load only when recording identity changes; target changes use setTargetSelection.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording])

  useEffect(() => {
    recordingPlaybackEngine.setTargetSelection(targetMode, customIds)
  }, [targetMode, customIds])

  const handlePlayPause = () => {
    if (playback.status === 'playing') {
      recordingPlaybackEngine.pause()
    } else if (playback.status === 'paused') {
      void recordingPlaybackEngine.resume()
    } else {
      void recordingPlaybackEngine.play()
    }
  }

  const toggleCustomEvent = (id: string) => {
    setCustomIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const isMicListening = vocal.status === 'listening'

  return (
    <div className="space-y-4" data-testid="vocal-practice-mode">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        <span>Back to recordings</span>
      </button>

      {/* Transport + non-destructive playback controls */}
      <div className="space-y-3 rounded-xl bg-slate-800/60 p-3.5 ring-1 ring-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePlayPause}
              aria-label={
                playback.status === 'playing'
                  ? 'Pause recording playback'
                  : playback.status === 'paused'
                    ? 'Resume recording playback'
                    : 'Play recording'
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              {playback.status === 'playing' ? (
                <>
                  <Pause className="size-3.5" aria-hidden />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="size-3.5" aria-hidden />
                  <span>{playback.status === 'paused' ? 'Resume' : 'Play'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => recordingPlaybackEngine.stop()}
              aria-label="Stop recording playback"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-600"
            >
              <Square className="size-3" aria-hidden />
              <span>Stop</span>
            </button>

            <button
              type="button"
              onClick={() => recordingPlaybackEngine.setLoop(!playback.loop)}
              aria-pressed={playback.loop}
              aria-label="Loop recording"
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 ${
                playback.loop
                  ? 'bg-sky-500/20 text-sky-200 ring-sky-400/50'
                  : 'bg-slate-800 text-slate-300 ring-white/10 hover:bg-slate-700'
              }`}
            >
              <Repeat className="size-3.5" aria-hidden />
              <span>Loop</span>
            </button>
          </div>

          <span className="font-mono text-xs text-slate-300" data-testid="recording-playback-time">
            {formatDurationMs(playback.currentTimeMs)} / {formatDurationMs(playback.durationMs)}
          </span>
        </div>

        <RecordingTimeline
          events={recording.events}
          durationMs={playback.durationMs}
          currentTimeMs={playback.currentTimeMs}
          targetEventIds={targetEventIds}
          onSeek={(ms) => recordingPlaybackEngine.seek(ms)}
        />

        <div className="flex items-center gap-2">
          <label htmlFor={seekId} className="sr-only">
            Seek recording
          </label>
          <input
            id={seekId}
            type="range"
            min={0}
            max={Math.max(playback.durationMs, 100)}
            step={50}
            value={playback.currentTimeMs}
            onChange={(event) => recordingPlaybackEngine.seek(Number(event.target.value))}
            className="w-full accent-sky-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
          <div className="flex items-center gap-1.5">
            <label htmlFor={speedId} className="text-slate-400">
              Speed
            </label>
            <select
              id={speedId}
              aria-label="Recording speed"
              value={playback.speedMultiplier}
              onChange={(event) => recordingPlaybackEngine.setSpeed(Number(event.target.value))}
              className="rounded bg-slate-900 px-2 py-1 font-mono ring-1 ring-white/10"
            >
              {SPEED_OPTIONS.map((speed) => (
                <option key={speed} value={speed}>
                  {speed}x
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor={transposeId} className="text-slate-400">
              Transpose
            </label>
            <select
              id={transposeId}
              aria-label="Transpose semitones"
              value={playback.transposeSemitones}
              onChange={(event) => recordingPlaybackEngine.setTranspose(Number(event.target.value))}
              className="rounded bg-slate-900 px-2 py-1 font-mono ring-1 ring-white/10"
            >
              {Array.from({ length: 25 }, (_, i) => i - 12).map((st) => (
                <option key={st} value={st}>
                  {st > 0 ? `+${st}` : st} st
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor={volumeId} className="text-slate-400">
              Volume
            </label>
            <input
              id={volumeId}
              aria-label="Accompaniment volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(playback.volume * 100)}
              onChange={(event) =>
                recordingPlaybackEngine.setVolume(Number(event.target.value) / 100)
              }
              className="w-20 accent-sky-400"
            />
            <span className="w-8 text-right font-mono text-[11px] text-slate-400">
              {Math.round(playback.volume * 100)}%
            </span>
          </div>
        </div>
      </div>

      {/* Target melody selector & Vocal Pitch Feedback integration */}
      <div className="space-y-3 rounded-xl bg-slate-800/40 p-3.5 ring-1 ring-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="block text-xs font-semibold text-slate-200">
              Vocal Practice Target Sequence
            </span>
            {polyphonic && (
              <p className="text-[11px] text-amber-200/90" data-testid="polyphonic-notice">
                Polyphonic accompaniment detected: choose which note sequence to sing (monophonic
                mic feedback compares against the selected target).
              </p>
            )}
          </div>
          <SegmentedControl<TargetSequenceMode>
            label="Target sequence mode"
            value={targetMode}
            options={TARGET_MODE_OPTIONS}
            onChange={setTargetMode}
          />
        </div>

        {targetMode === 'custom' && (
          <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto rounded-lg bg-slate-900/70 p-2 ring-1 ring-white/5">
            {recording.events.map((ev) => {
              const checked = customIds.has(ev.id)
              return (
                <button
                  key={ev.id}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleCustomEvent(ev.id)}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] ring-1 ${
                    checked
                      ? 'bg-sky-500 text-slate-950 ring-sky-400'
                      : 'bg-slate-800 text-slate-300 ring-white/10 hover:bg-slate-700'
                  }`}
                >
                  {midiToNoteName(ev.midi)} @ {(ev.startTimeMs / 1000).toFixed(1)}s
                </button>
              )
            })}
          </div>
        )}

        <TargetNoteDisplay targetMidi={playback.activeTargetMidi} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (isMicListening ? vocalPitchEngine.stop() : void vocalPitchEngine.start())}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              isMicListening
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-slate-800 text-slate-200 ring-1 ring-white/10 hover:bg-slate-700'
            }`}
          >
            {isMicListening ? (
              <>
                <MicOff className="size-3.5" aria-hidden />
                <span>Stop vocal mic</span>
              </>
            ) : (
              <>
                <Mic className="size-3.5" aria-hidden />
                <span>Enable vocal mic feedback</span>
              </>
            )}
          </button>
          {vocal.error && <span className="text-xs text-rose-300">{vocal.error}</span>}
        </div>

        {playback.activeTargetMidi !== null && (
          <VocalPitchFeedback
            targetMidi={playback.activeTargetMidi}
            detected={vocal.result}
            toleranceCents={toleranceCents}
            onToleranceChange={setToleranceCents}
          />
        )}
      </div>
    </div>
  )
}
