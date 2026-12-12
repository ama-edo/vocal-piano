import { Keyboard, Piano, Settings } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useKeyboardStore } from '../../stores/useKeyboardStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { PianoStatus } from '../piano/PianoStatus'
import { KeyboardMappingSettings } from '../settings/KeyboardMappingSettings'

function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const showNoteLabels = useSettingsStore((state) => state.showNoteLabels)
  const showSolfegeLabels = useSettingsStore((state) => state.showSolfegeLabels)
  const showKeyboardHints = useSettingsStore((state) => state.showKeyboardHints)
  const setShowNoteLabels = useSettingsStore((state) => state.setShowNoteLabels)
  const setShowSolfegeLabels = useSettingsStore((state) => state.setShowSolfegeLabels)
  const setShowKeyboardHints = useSettingsStore((state) => state.setShowKeyboardHints)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-full p-2 text-slate-300 hover:bg-white/10"
        aria-label="Settings"
        aria-expanded={open}
        aria-controls={menuId}
      >
        <Settings className="size-5" aria-hidden />
      </button>
      {open && (
        <div
          id={menuId}
          role="dialog"
          aria-label="Display settings"
          className="absolute right-0 z-30 mt-2 w-56 space-y-3 rounded-xl bg-slate-800 p-4 text-sm text-slate-200 shadow-xl ring-1 ring-white/10"
        >
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>Show note names</span>
            <input
              type="checkbox"
              checked={showNoteLabels}
              onChange={(event) => setShowNoteLabels(event.target.checked)}
              className="size-4 accent-sky-400"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>Show solfege</span>
            <input
              type="checkbox"
              checked={showSolfegeLabels}
              onChange={(event) => setShowSolfegeLabels(event.target.checked)}
              className="size-4 accent-sky-400"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>Show keyboard keys</span>
            <input
              type="checkbox"
              checked={showKeyboardHints}
              onChange={(event) => setShowKeyboardHints(event.target.checked)}
              className="size-4 accent-sky-400"
            />
          </label>
        </div>
      )}
    </div>
  )
}

export function AppHeader() {
  const [keyboardModalOpen, setKeyboardModalOpen] = useState(false)

  useEffect(() => {
    if (!keyboardModalOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !useKeyboardStore.getState().isCapturingKey) {
        setKeyboardModalOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [keyboardModalOpen])

  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="rounded-lg bg-sky-500/15 p-2 text-sky-300">
            <Piano className="size-5" aria-hidden />
          </div>
          <h1 className="truncate text-base font-semibold text-slate-100 sm:text-lg">
            Virtual Piano &amp; Vocal Practice
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <PianoStatus compact />
          <button
            type="button"
            onClick={() => setKeyboardModalOpen(true)}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10"
            aria-label="Keyboard mapping"
            title="Keyboard mapping"
          >
            <Keyboard className="size-5" aria-hidden />
          </button>
          <SettingsMenu />
        </div>
      </header>

      {keyboardModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard mapping settings"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setKeyboardModalOpen(false)
          }}
        >
          <KeyboardMappingSettings onClose={() => setKeyboardModalOpen(false)} />
        </div>
      )}
    </>
  )
}
