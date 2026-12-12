import { Circle, Pause, Play, Save, Square, Trash2 } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'
import type { CompletedRecordingData } from '../../engines/recording/PianoRecordingEngine'
import { usePianoRecording } from '../../hooks/useRecordingEngine'
import { pianoRecordingEngine } from '../../runtime/pianoRuntime'
import { useRecordingStore } from '../../stores/useRecordingStore'
import { formatDurationMs } from '../../utils/musicFormatting'

/**
 * Non-blocking MIDI piano recording bar (Phase 4.10).
 * Captures live mouse, touch, and computer keyboard input via PianoController.
 */
export function RecordingControls() {
  const snapshot = usePianoRecording()
  const saveRecording = useRecordingStore((state) => state.saveRecording)
  const nameId = useId()

  const [pending, setPending] = useState<CompletedRecordingData | null>(null)
  const [name, setName] = useState('')
  const [savedNotice, setSavedNotice] = useState<string | null>(null)

  // Cleanly stop/discard if unmounted while recording.
  useEffect(() => {
    return () => {
      if (pianoRecordingEngine.getSnapshot().status !== 'idle') {
        pianoRecordingEngine.discard()
      }
    }
  }, [])

  const handleStart = () => {
    setPending(null)
    setSavedNotice(null)
    pianoRecordingEngine.start()
  }

  const handleStop = () => {
    const result = pianoRecordingEngine.stop()
    if (result.events.length > 0) {
      setPending(result)
      setName(`Recording ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`)
    } else {
      setPending(null)
      setSavedNotice('No notes were recorded.')
    }
  }

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    if (!pending || !name.trim()) return
    const saved = saveRecording(name.trim(), pending.durationMs, pending.events)
    if (saved) {
      setPending(null)
      setName('')
      setSavedNotice(`Saved "${saved.name}" (${saved.events.length} notes).`)
    }
  }

  return (
    <section
      aria-label="Piano recording controls"
      data-testid="recording-controls"
      className="flex flex-col gap-2.5 rounded-xl bg-slate-900/75 px-4 py-2.5 text-xs text-slate-200 ring-1 ring-white/10"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-2">
          {snapshot.status === 'idle' ? (
            <button
              type="button"
              onClick={handleStart}
              aria-label="Start recording"
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3 py-1.5 font-semibold text-white hover:bg-rose-400"
            >
              <Circle className="size-3 fill-current" aria-hidden />
              <span>Record</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() =>
                  snapshot.status === 'recording'
                    ? pianoRecordingEngine.pause()
                    : pianoRecordingEngine.resume()
                }
                aria-label={snapshot.status === 'recording' ? 'Pause recording' : 'Resume recording'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-300"
              >
                {snapshot.status === 'recording' ? (
                  <>
                    <Pause className="size-3.5" aria-hidden />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="size-3.5" aria-hidden />
                    <span>Resume</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStop}
                aria-label="Stop recording"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700 px-3 py-1.5 font-semibold text-slate-100 hover:bg-slate-600"
              >
                <Square className="size-3" aria-hidden />
                <span>Stop</span>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-slate-300">
          <span
            data-testid="recording-status"
            data-status={snapshot.status}
            className={`rounded-full px-2 py-0.5 text-[11px] font-sans font-medium ${
              snapshot.status === 'recording'
                ? 'bg-rose-500/20 text-rose-200'
                : snapshot.status === 'paused'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'bg-slate-800 text-slate-400'
            }`}
          >
            {snapshot.status === 'recording'
              ? 'Recording'
              : snapshot.status === 'paused'
                ? 'Paused'
                : 'Ready'}
          </span>
          <span data-testid="recording-elapsed">{formatDurationMs(snapshot.elapsedMs)}</span>
          <span className="text-slate-400" data-testid="recording-note-count">
            {snapshot.recordedEventCount} notes
          </span>
        </div>

        {savedNotice && (
          <span role="status" className="text-emerald-300">
            {savedNotice}
          </span>
        )}
      </div>

      {pending && (
        <form
          onSubmit={handleSave}
          aria-label="Save piano recording"
          className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-2.5"
        >
          <label htmlFor={nameId} className="text-slate-400">
            Save ({pending.events.length} notes, {formatDurationMs(pending.durationMs)}):
          </label>
          <input
            id={nameId}
            type="text"
            aria-label="Recording name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Recording name"
            className="w-48 rounded-md bg-slate-800 px-2.5 py-1 text-xs text-slate-100 ring-1 ring-white/10"
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
          >
            <Save className="size-3.5" aria-hidden />
            <span>Save</span>
          </button>
          <button
            type="button"
            onClick={() => setPending(null)}
            aria-label="Discard recording"
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300 hover:bg-slate-700"
          >
            <Trash2 className="size-3.5" aria-hidden />
            <span>Discard</span>
          </button>
        </form>
      )}
    </section>
  )
}
