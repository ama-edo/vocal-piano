import { memo, type CSSProperties } from 'react'
import type { PianoKeyPointerHandlers } from '../../hooks/usePianoInput'
import { usePianoStore } from '../../stores/usePianoStore'
import type { PianoKeyMusicInfo } from '../../types/music'
import type { PianoKeyData } from '../../types/piano'
import { describeMusicInfo } from '../../utils/musicFormatting'
import { SolfegeLabel } from '../music/SolfegeLabel'

export interface PianoKeyProps {
  keyData: PianoKeyData
  /** Musical interpretation from the Music Engine (labels only, never audio). */
  musicInfo: PianoKeyMusicInfo
  /** Total white keys in the visible range (for black-key positioning). */
  whiteKeyCount: number
  showNoteLabel: boolean
  showSolfegeLabel: boolean
  keyboardHint?: string
  handlers: PianoKeyPointerHandlers
}

const BLACK_KEY_WIDTH_RATIO = 0.6

function solfegeColor(info: PianoKeyMusicInfo, isBlack: boolean): string {
  if (info.isTonic) return isBlack ? 'text-sky-300 font-bold' : 'text-sky-700 font-bold'
  if (!info.isDiatonic) return isBlack ? 'text-slate-400 italic' : 'text-slate-400 italic'
  return isBlack ? 'text-slate-100 font-semibold' : 'text-slate-700 font-semibold'
}

/**
 * One piano key. Subscribes only to its own pressed state so pressing a note
 * re-renders a single key, not the whole keyboard.
 */
export const PianoKey = memo(function PianoKey({
  keyData,
  musicInfo,
  whiteKeyCount,
  showNoteLabel,
  showSolfegeLabel,
  keyboardHint,
  handlers,
}: PianoKeyProps) {
  const { midi, noteName, isBlack, whiteIndex } = keyData
  const isActive = usePianoStore((state) => state.activeNotes.has(midi))

  const style: CSSProperties | undefined = isBlack
    ? {
        left: `${(whiteIndex / whiteKeyCount) * 100}%`,
        width: `${(BLACK_KEY_WIDTH_RATIO / whiteKeyCount) * 100}%`,
      }
    : undefined

  const base =
    'flex select-none flex-col items-center justify-end gap-0.5 touch-none transition-[background-color,transform,box-shadow] duration-75'
  const variant = isBlack
    ? `absolute top-0 z-10 h-[62%] -translate-x-1/2 rounded-b-md pb-1.5 shadow-[0_4px_6px_rgba(0,0,0,0.5)] ${
        isActive
          ? 'bg-sky-600 shadow-[0_2px_3px_rgba(0,0,0,0.5)]'
          : 'bg-gradient-to-b from-slate-800 to-slate-950 hover:from-slate-700'
      }`
    : `relative h-full min-w-6 flex-1 rounded-b-lg border border-slate-300 pb-2 ${
        isActive
          ? 'bg-sky-200 shadow-inner'
          : musicInfo.isDiatonic
            ? 'bg-gradient-to-b from-white to-slate-100 hover:to-slate-200'
            : 'bg-gradient-to-b from-slate-100 to-slate-200 hover:to-slate-300'
      }`
  const textSize = isBlack ? 'text-[9px] sm:text-[10px]' : 'text-[10px] sm:text-xs'

  return (
    <div
      role="button"
      aria-label={musicInfo.noteName}
      aria-description={describeMusicInfo(musicInfo)}
      aria-pressed={isActive}
      data-midi={midi}
      data-note={noteName}
      data-spelled-note={musicInfo.noteName}
      data-solfege={musicInfo.solfege}
      data-octave-position={musicInfo.octavePosition}
      data-diatonic={musicInfo.isDiatonic}
      data-active={isActive || undefined}
      className={`${base} ${variant}`}
      style={style}
      onContextMenu={(event) => event.preventDefault()}
      {...handlers}
    >
      {keyboardHint && (
        <span
          className={`mb-0.5 rounded px-1 font-mono text-[10px] font-semibold uppercase sm:text-xs ${
            isBlack ? 'text-slate-400' : 'bg-slate-200/80 text-slate-600'
          }`}
        >
          {keyboardHint}
        </span>
      )}
      {showSolfegeLabel && (
        <SolfegeLabel
          text={musicInfo.solfege}
          octavePosition={musicInfo.octavePosition}
          className={`${textSize} ${solfegeColor(musicInfo, isBlack)}`}
        />
      )}
      {showNoteLabel && (
        <span
          className={`${textSize} ${
            isBlack ? 'text-slate-400' : musicInfo.isTonic ? 'font-bold text-slate-800' : 'text-slate-500'
          }`}
        >
          {musicInfo.pitchName}
        </span>
      )}
    </div>
  )
})
