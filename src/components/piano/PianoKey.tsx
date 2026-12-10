import { memo, type CSSProperties } from 'react'
import type { PianoKeyPointerHandlers } from '../../hooks/usePianoInput'
import { usePianoStore } from '../../stores/usePianoStore'
import type { PianoKeyData } from '../../types/piano'

export interface PianoKeyProps {
  keyData: PianoKeyData
  /** Total white keys in the visible range (for black-key positioning). */
  whiteKeyCount: number
  showNoteLabel: boolean
  keyboardHint?: string
  handlers: PianoKeyPointerHandlers
}

const BLACK_KEY_WIDTH_RATIO = 0.6

/**
 * One piano key. Subscribes only to its own pressed state so pressing a note
 * re-renders a single key, not the whole keyboard.
 */
export const PianoKey = memo(function PianoKey({
  keyData,
  whiteKeyCount,
  showNoteLabel,
  keyboardHint,
  handlers,
}: PianoKeyProps) {
  const { midi, noteName, isBlack, whiteIndex } = keyData
  const isActive = usePianoStore((state) => state.activeNotes.has(midi))
  const isC = noteName.startsWith('C') && !isBlack

  const style: CSSProperties | undefined = isBlack
    ? {
        left: `${(whiteIndex / whiteKeyCount) * 100}%`,
        width: `${(BLACK_KEY_WIDTH_RATIO / whiteKeyCount) * 100}%`,
      }
    : undefined

  const base =
    'flex select-none flex-col items-center justify-end touch-none transition-[background-color,transform,box-shadow] duration-75'
  const variant = isBlack
    ? `absolute top-0 z-10 h-[62%] -translate-x-1/2 rounded-b-md pb-2 shadow-[0_4px_6px_rgba(0,0,0,0.5)] ${
        isActive
          ? 'bg-sky-600 shadow-[0_2px_3px_rgba(0,0,0,0.5)]'
          : 'bg-gradient-to-b from-slate-800 to-slate-950 hover:from-slate-700'
      }`
    : `relative h-full min-w-6 flex-1 rounded-b-lg border border-slate-300 pb-3 ${
        isActive
          ? 'bg-sky-200 shadow-inner'
          : 'bg-gradient-to-b from-white to-slate-100 hover:to-slate-200'
      }`

  return (
    <div
      role="button"
      aria-label={noteName}
      aria-pressed={isActive}
      data-midi={midi}
      data-note={noteName}
      data-active={isActive || undefined}
      className={`${base} ${variant}`}
      style={style}
      onContextMenu={(event) => event.preventDefault()}
      {...handlers}
    >
      {keyboardHint && (
        <span
          className={`mb-1 rounded px-1 font-mono text-[10px] font-semibold uppercase sm:text-xs ${
            isBlack ? 'text-slate-300' : 'bg-slate-200/80 text-slate-600'
          }`}
        >
          {keyboardHint}
        </span>
      )}
      {showNoteLabel && !isBlack && (
        <span
          className={`text-[10px] sm:text-xs ${
            isC ? 'font-bold text-slate-800' : 'font-medium text-slate-500'
          }`}
        >
          {noteName}
        </span>
      )}
    </div>
  )
})
