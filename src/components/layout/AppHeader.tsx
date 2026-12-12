import { Bookmark, Disc, Headphones, Keyboard, Music, Piano, Settings } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useKeyboardStore } from '../../stores/useKeyboardStore'
import { PianoStatus } from '../piano/PianoStatus'
import { PracticePresetList } from '../practice/PracticePresetList'
import { RecordingLibrary } from '../recording/RecordingLibrary'
import { DisplaySettings } from '../settings/DisplaySettings'
import { KeyboardMappingSettings } from '../settings/KeyboardMappingSettings'
import { SongLibrary } from '../songs/SongLibrary'
import { EarTrainingModal } from '../training/EarTrainingModal'

function SettingsMenu() {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef<HTMLDivElement>(null)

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
          className="absolute right-0 z-30 mt-2 w-72 rounded-xl bg-slate-800 p-4 text-sm text-slate-200 shadow-xl ring-1 ring-white/10"
        >
          <DisplaySettings />
        </div>
      )}
    </div>
  )
}

export function AppHeader() {
  const [activeModal, setActiveModal] = useState<
    'keyboard' | 'presets' | 'songs' | 'training' | 'recordings' | null
  >(null)

  useEffect(() => {
    if (!activeModal) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !useKeyboardStore.getState().isCapturingKey) {
        setActiveModal(null)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeModal])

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
            onClick={() => setActiveModal('songs')}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10"
            aria-label="Song library"
            title="Song library & SATB tracks"
          >
            <Music className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('recordings')}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10"
            aria-label="Piano recordings"
            title="Piano recordings & vocal accompaniment"
          >
            <Disc className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('training')}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10"
            aria-label="Ear training"
            title="Interval & chord training"
          >
            <Headphones className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('presets')}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10"
            aria-label="Practice presets"
            title="Practice presets"
          >
            <Bookmark className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setActiveModal('keyboard')}
            className="rounded-full p-2 text-slate-300 hover:bg-white/10"
            aria-label="Keyboard mapping"
            title="Keyboard mapping"
          >
            <Keyboard className="size-5" aria-hidden />
          </button>
          <SettingsMenu />
        </div>
      </header>

      {activeModal === 'keyboard' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Keyboard mapping settings"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveModal(null)
          }}
        >
          <KeyboardMappingSettings onClose={() => setActiveModal(null)} />
        </div>
      )}

      {activeModal === 'presets' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Practice presets"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveModal(null)
          }}
        >
          <PracticePresetList onClose={() => setActiveModal(null)} />
        </div>
      )}

      {activeModal === 'songs' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Song library"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveModal(null)
          }}
        >
          <SongLibrary onClose={() => setActiveModal(null)} />
        </div>
      )}

      {activeModal === 'training' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ear training"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveModal(null)
          }}
        >
          <EarTrainingModal onClose={() => setActiveModal(null)} />
        </div>
      )}

      {activeModal === 'recordings' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Piano recordings"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveModal(null)
          }}
        >
          <RecordingLibrary onClose={() => setActiveModal(null)} />
        </div>
      )}
    </>
  )
}
