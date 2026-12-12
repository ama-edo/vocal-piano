import { AlertTriangle, Plus, X } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import { DEFAULT_KEYBOARD_MAPPING, getKeyLabel } from '../../engines/keyboard/keyboardMapping'
import { midiToNoteName } from '../../engines/music/midi'
import {
  findDuplicateKeyboardAssignment,
  validateKeyboardAssignment,
} from '../../services/settingsStorage'
import { useKeyboardStore } from '../../stores/useKeyboardStore'
import type { KeyboardMapping, KeyboardMappingConflict } from '../../types/keyboard'
import { MAX_END_OCTAVE, MIN_START_OCTAVE, createOctaveRange } from '../../utils/pianoLayout'
import { KeyboardKeyAssignment } from './KeyboardKeyAssignment'
import { KeyboardMappingReset } from './KeyboardMappingReset'

export interface KeyboardMappingSettingsProps {
  onClose?: () => void
}

type CaptureTarget =
  | { kind: 'change'; previousCode: string; midi: number }
  | { kind: 'add'; midi: number }

interface PendingConflict {
  conflict: KeyboardMappingConflict
  target: CaptureTarget
}

const ALL_SELECTABLE_MIDIS = (() => {
  const { startMidi, endMidi } = createOctaveRange(
    MIN_START_OCTAVE,
    MAX_END_OCTAVE - MIN_START_OCTAVE,
  )
  return Array.from({ length: endMidi - startMidi + 1 }, (_, index) => startMidi + index)
})()

function isDefaultMapping(mapping: KeyboardMapping): boolean {
  const keys = Object.keys(mapping)
  const defaultKeys = Object.keys(DEFAULT_KEYBOARD_MAPPING)
  if (keys.length !== defaultKeys.length) return false
  return defaultKeys.every((code) => mapping[code] === DEFAULT_KEYBOARD_MAPPING[code])
}

/**
 * Interactive physical keyboard mapping editor (Phase 3.2).
 * Supports viewing, assigning, changing, removing, duplicate-conflict
 * resolution, unsupported-key validation, and reset to defaults.
 */
export function KeyboardMappingSettings({ onClose }: KeyboardMappingSettingsProps) {
  const mapping = useKeyboardStore((state) => state.mapping)
  const replaceKeyAssignment = useKeyboardStore((state) => state.replaceKeyAssignment)
  const unassignKey = useKeyboardStore((state) => state.unassignKey)
  const setCapturingKey = useKeyboardStore((state) => state.setCapturingKey)
  const resetMapping = useKeyboardStore((state) => state.resetMapping)

  const addNoteId = useId()
  const [selectedAddMidi, setSelectedAddMidi] = useState<number>(74) // D5 (next after default C5)
  const [captureTarget, setCaptureTarget] = useState<CaptureTarget | null>(null)
  const [pendingConflict, setPendingConflict] = useState<PendingConflict | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const entries = useMemo(
    () =>
      Object.entries(mapping)
        .map(([code, midi]) => ({ code, midi, noteName: midiToNoteName(midi) }))
        .sort((a, b) => a.midi - b.midi || a.code.localeCompare(b.code)),
    [mapping],
  )

  const matchesDefault = useMemo(() => isDefaultMapping(mapping), [mapping])

  // Pause piano playback while capturing a key binding.
  useEffect(() => {
    setCapturingKey(captureTarget !== null)
    return () => setCapturingKey(false)
  }, [captureTarget, setCapturingKey])

  useEffect(() => {
    if (!captureTarget) return

    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault()
      event.stopPropagation()

      if (event.code === 'Escape') {
        setCaptureTarget(null)
        setErrorMessage(null)
        return
      }

      const validation = validateKeyboardAssignment(event.code, captureTarget.midi)
      if (!validation.valid) {
        setErrorMessage(
          `Unsupported key "${event.code}". Use a letter, number, or punctuation key.`,
        )
        return
      }

      const conflict = findDuplicateKeyboardAssignment(
        useKeyboardStore.getState().mapping,
        event.code,
        captureTarget.midi,
      )
      if (conflict) {
        setPendingConflict({ conflict, target: captureTarget })
        setCaptureTarget(null)
        setErrorMessage(null)
        return
      }

      const previousCode = captureTarget.kind === 'change' ? captureTarget.previousCode : null
      replaceKeyAssignment(previousCode, event.code, captureTarget.midi)
      setCaptureTarget(null)
      setErrorMessage(null)
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [captureTarget, replaceKeyAssignment])

  const startCapture = (target: CaptureTarget) => {
    setPendingConflict(null)
    setErrorMessage(null)
    setCaptureTarget(target)
  }

  const confirmConflict = () => {
    if (!pendingConflict) return
    const { conflict, target } = pendingConflict
    const previousCode = target.kind === 'change' ? target.previousCode : null
    replaceKeyAssignment(previousCode, conflict.code, target.midi)
    setPendingConflict(null)
    setErrorMessage(null)
  }

  const handleReset = () => {
    setCaptureTarget(null)
    setPendingConflict(null)
    setErrorMessage(null)
    resetMapping()
  }

  return (
    <div className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-2xl bg-slate-900 text-slate-100 shadow-2xl ring-1 ring-white/15">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold">Keyboard Mapping</h2>
          <p className="text-xs text-slate-400">
            Assign physical computer keys to piano notes. Press Esc to cancel capture.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard mapping"
            className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <div className="space-y-3 overflow-y-auto px-5 py-4">
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-200 ring-1 ring-rose-500/30"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{errorMessage}</span>
          </div>
        )}

        {pendingConflict && (
          <div
            role="alert"
            data-testid="duplicate-conflict-alert"
            className="space-y-2 rounded-lg bg-amber-500/15 px-3 py-2.5 text-xs text-amber-100 ring-1 ring-amber-400/30"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-300" aria-hidden />
              <span>
                Key <kbd className="font-mono font-semibold">{getKeyLabel(pendingConflict.conflict.code)}</kbd>{' '}
                is already assigned to{' '}
                <strong className="font-mono">
                  {midiToNoteName(pendingConflict.conflict.existingMidi)}
                </strong>
                . Reassign it to{' '}
                <strong className="font-mono">
                  {midiToNoteName(pendingConflict.conflict.requestedMidi)}
                </strong>
                ?
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingConflict(null)}
                className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmConflict}
                className="rounded-md bg-amber-400 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                Reassign
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-800/50 p-3 ring-1 ring-white/10">
          <label htmlFor={addNoteId} className="text-xs font-medium text-slate-300">
            Add note
          </label>
          <select
            id={addNoteId}
            value={selectedAddMidi}
            onChange={(event) => setSelectedAddMidi(Number(event.target.value))}
            className="rounded-md bg-slate-800 px-2 py-1 font-mono text-xs ring-1 ring-white/10"
          >
            {ALL_SELECTABLE_MIDIS.map((midi) => (
              <option key={midi} value={midi}>
                {midiToNoteName(midi)}
              </option>
            ))}
          </select>
          {captureTarget?.kind === 'add' ? (
            <button
              type="button"
              onClick={() => setCaptureTarget(null)}
              className="ml-auto inline-flex items-center gap-1 rounded-md bg-sky-500/20 px-3 py-1 text-xs font-medium text-sky-200 ring-1 ring-sky-400"
            >
              Press a key… (Cancel)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startCapture({ kind: 'add', midi: selectedAddMidi })}
              className="ml-auto inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Plus className="size-3.5" aria-hidden />
              <span>Assign key</span>
            </button>
          )}
        </div>

        {entries.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No keys mapped. Add a note above or reset to defaults.
          </p>
        ) : (
          <ul className="space-y-1.5" aria-label="Mapped keyboard keys">
            {entries.map(({ code, midi, noteName }) => (
              <KeyboardKeyAssignment
                key={code}
                code={code}
                midi={midi}
                noteName={noteName}
                isCapturing={captureTarget?.kind === 'change' && captureTarget.previousCode === code}
                onStartCapture={() => startCapture({ kind: 'change', previousCode: code, midi })}
                onCancelCapture={() => setCaptureTarget(null)}
                onRemove={() => unassignKey(code)}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-white/10 px-5 py-3">
        <KeyboardMappingReset disabled={matchesDefault} onReset={handleReset} />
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
