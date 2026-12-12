import { useId, useMemo } from 'react'
import { getReferenceDoOptions } from '../../engines/music/key'
import { useResolvedKey } from '../../hooks/useResolvedKey'
import { useMusicStore } from '../../stores/useMusicStore'

/** Chooses the octave in which Do is the "normal" (undotted) Do. */
export function ReferenceDoSelector() {
  const id = useId()
  const key = useResolvedKey()
  const setReferenceDo = useMusicStore((state) => state.setReferenceDo)
  const options = useMemo(() => getReferenceDoOptions(key), [key])

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-slate-400">
        Do =
      </label>
      <select
        id={id}
        aria-label="Reference Do"
        value={key.referenceDoMidi}
        onChange={(event) => setReferenceDo(Number(event.target.value))}
        className="rounded-lg bg-slate-800 px-2 py-1.5 font-mono text-sm ring-1 ring-white/10"
      >
        {options.map((option) => (
          <option key={option.midi} value={option.midi}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
