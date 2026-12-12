import { useMemo } from 'react'
import { getScaleSolfege } from '../../engines/music/solfege'
import { spelledNoteToString } from '../../engines/music/spelling'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import { formatKeyName } from '../../utils/musicFormatting'
import { AccidentalSelector } from './AccidentalSelector'
import { KeySelector } from './KeySelector'
import { ReferenceDoSelector } from './ReferenceDoSelector'
import { ScaleSelector } from './ScaleSelector'
import { SolfegeSelector } from './SolfegeSelector'

/** Music configuration panel plus a summary of the current scale. */
export function MusicSettings() {
  const key = useResolvedKey()
  const scaleSummary = useMemo(() => {
    const syllables = getScaleSolfege(key.scale, {
      doNote: key.doNote,
      convention: key.solfegeConvention,
    })
    return key.scale.map((note, index) => ({
      note: spelledNoteToString(note),
      solfege: syllables[index],
    }))
  }, [key])

  return (
    <section
      aria-label="Music settings"
      className="w-full max-w-6xl space-y-3 rounded-xl bg-slate-900/60 px-4 py-3 ring-1 ring-white/10"
    >
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <KeySelector />
        <ScaleSelector />
        <SolfegeSelector />
        <ReferenceDoSelector />
        <AccidentalSelector />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold text-slate-200" data-testid="key-name">
          {formatKeyName(key)}
        </span>
        <ol className="flex flex-wrap gap-x-3 gap-y-1" data-testid="scale-summary">
          {scaleSummary.map(({ note, solfege }) => (
            <li key={note} className="flex items-baseline gap-1">
              <span className="font-mono text-slate-200">{note}</span>
              <span className="text-xs text-sky-300">{solfege}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
