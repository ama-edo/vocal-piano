import { useLayoutEffect, useMemo, useRef } from 'react'
import { getPianoKeyMusicInfo } from '../../engines/music/key'
import { getKeyboardHints } from '../../engines/keyboard/keyboardMapping'
import { usePianoPointerInput } from '../../hooks/usePianoInput'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import { useKeyboardStore } from '../../stores/useKeyboardStore'
import { usePianoStore } from '../../stores/usePianoStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { buildPianoKeys, countWhiteKeys, createOctaveRange } from '../../utils/pianoLayout'
import { PianoKey } from './PianoKey'

const MIN_WHITE_KEY_WIDTH_PX = 28
const MIDDLE_C = 60

export function PianoKeyboard() {
  const startOctave = usePianoStore((state) => state.startOctave)
  const octaveCount = usePianoStore((state) => state.octaveCount)
  const mapping = useKeyboardStore((state) => state.mapping)
  const showNoteLabels = useSettingsStore((state) => state.showNoteLabels)
  const showSolfegeLabels = useSettingsStore((state) => state.showSolfegeLabels)
  const showKeyboardHints = useSettingsStore((state) => state.showKeyboardHints)
  const handlers = usePianoPointerInput()
  const scrollRef = useRef<HTMLDivElement>(null)
  const keyboardHints = useMemo(() => getKeyboardHints(mapping), [mapping])

  const keys = useMemo(
    () => buildPianoKeys(createOctaveRange(startOctave, octaveCount)),
    [startOctave, octaveCount],
  )
  const whiteKeyCount = useMemo(() => countWhiteKeys(keys), [keys])
  const resolvedKey = useResolvedKey()
  // Labels only: changing the key never rebuilds keys or changes their MIDI pitch.
  const musicInfo = useMemo(
    () => new Map(keys.map((key) => [key.midi, getPianoKeyMusicInfo(key.midi, resolvedKey)])),
    [keys, resolvedKey],
  )
  const whiteKeys = keys.filter((key) => !key.isBlack)
  const blackKeys = keys.filter((key) => key.isBlack)

  // On narrow screens the keyboard scrolls; keep middle C in view.
  useLayoutEffect(() => {
    const container = scrollRef.current
    if (!container || container.scrollWidth <= container.clientWidth) return
    const middleC = container.querySelector<HTMLElement>(`[data-midi="${MIDDLE_C}"]`)
    const anchor = middleC ?? container.querySelector<HTMLElement>('[data-midi]')
    if (anchor) {
      container.scrollLeft = anchor.offsetLeft - container.clientWidth / 2 + anchor.offsetWidth * 3
    }
  }, [keys])

  const renderKey = (key: (typeof keys)[number]) => (
    <PianoKey
      key={key.midi}
      keyData={key}
      musicInfo={musicInfo.get(key.midi)!}
      whiteKeyCount={whiteKeyCount}
      showNoteLabel={showNoteLabels}
      showSolfegeLabel={showSolfegeLabels}
      keyboardHint={showKeyboardHints ? keyboardHints.get(key.midi) : undefined}
      handlers={handlers}
    />
  )

  return (
    <div
      ref={scrollRef}
      className="w-full overflow-x-auto overscroll-x-contain rounded-xl bg-slate-900 p-2 pt-3 shadow-2xl ring-1 ring-white/10 sm:p-3 sm:pt-4"
    >
      <div
        role="group"
        aria-label="Piano keyboard"
        data-testid="piano-keyboard"
        className="relative flex h-[clamp(9rem,42vh,18rem)] touch-none select-none"
        style={{ minWidth: whiteKeyCount * MIN_WHITE_KEY_WIDTH_PX }}
      >
        {whiteKeys.map(renderKey)}
        {blackKeys.map(renderKey)}
      </div>
    </div>
  )
}
