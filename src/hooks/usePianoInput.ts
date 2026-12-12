import { useEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { KeyboardEngine } from '../engines/keyboard/KeyboardEngine'
import { pianoController } from '../runtime/pianoRuntime'
import { useKeyboardStore } from '../stores/useKeyboardStore'
import type { InputSourceId } from '../types/piano'

export function pointerSourceId(pointerId: number): InputSourceId {
  return `pointer:${pointerId}`
}

/** Attaches physical computer-keyboard input and syncs live mapping changes. */
export function useComputerKeyboardInput(): void {
  const mapping = useKeyboardStore((state) => state.mapping)
  const isCapturingKey = useKeyboardStore((state) => state.isCapturingKey)
  const engineRef = useRef<KeyboardEngine | null>(null)

  useEffect(() => {
    const engine = new KeyboardEngine({
      mapping: useKeyboardStore.getState().mapping,
      onNoteOn: (midi, source) => pianoController.noteOn(midi, source),
      onNoteOff: (midi, source) => pianoController.noteOff(midi, source),
    })
    engine.setEnabled(!useKeyboardStore.getState().isCapturingKey)
    engine.attach()
    engineRef.current = engine
    return () => {
      engine.detach()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setMapping(mapping)
  }, [mapping])

  useEffect(() => {
    engineRef.current?.setEnabled(!isCapturingKey)
  }, [isCapturingKey])
}

export interface PianoKeyPointerHandlers {
  onPointerDown(event: ReactPointerEvent<HTMLElement>): void
  onPointerUp(event: ReactPointerEvent<HTMLElement>): void
  onPointerCancel(event: ReactPointerEvent<HTMLElement>): void
  onPointerLeave(event: ReactPointerEvent<HTMLElement>): void
  onPointerEnter(event: ReactPointerEvent<HTMLElement>): void
}

function readMidi(event: ReactPointerEvent<HTMLElement>): number | null {
  const value = event.currentTarget.dataset.midi
  return value === undefined ? null : Number(value)
}

/**
 * Pointer handlers shared by every key (mouse, touch and pen).
 * Each pointer is its own input source, so multi-touch chords work and
 * sliding a finger/mouse across keys plays a glissando.
 */
export function usePianoPointerInput(): PianoKeyPointerHandlers {
  // Safety net: release a pointer's notes even if "up" happens off the piano.
  useEffect(() => {
    const release = (event: PointerEvent) =>
      pianoController.releaseSource(pointerSourceId(event.pointerId))
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [])

  return useMemo<PianoKeyPointerHandlers>(() => {
    const press = (event: ReactPointerEvent<HTMLElement>) => {
      const midi = readMidi(event)
      if (midi !== null) pianoController.noteOn(midi, pointerSourceId(event.pointerId))
    }
    const release = (event: ReactPointerEvent<HTMLElement>) => {
      const midi = readMidi(event)
      if (midi !== null) pianoController.noteOff(midi, pointerSourceId(event.pointerId))
    }

    return {
      onPointerDown: (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return
        event.preventDefault()
        // Touch implicitly captures the pointer; release it so enter/leave
        // fire while sliding across keys.
        const target = event.currentTarget
        if (target.hasPointerCapture?.(event.pointerId)) {
          target.releasePointerCapture(event.pointerId)
        }
        press(event)
      },
      onPointerUp: release,
      onPointerCancel: release,
      onPointerLeave: release,
      onPointerEnter: (event) => {
        // Glissando: entering a key while the primary button/finger is down.
        if ((event.buttons & 1) === 1) press(event)
      },
    }
  }, [])
}
