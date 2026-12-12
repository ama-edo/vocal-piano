import { useId, useMemo } from 'react'
import { getTonicOptions } from '../../engines/music/key'
import { useMusicStore } from '../../stores/useMusicStore'
import type { Tonic } from '../../types/music'

/** Selects one of the 12 chromatic tonics; labels follow the spelling preference. */
export function KeySelector() {
  const id = useId()
  const tonic = useMusicStore((state) => state.tonic)
  const scaleType = useMusicStore((state) => state.scaleType)
  const preference = useMusicStore((state) => state.accidentalPreference)
  const setTonic = useMusicStore((state) => state.setTonic)
  const options = useMemo(() => getTonicOptions(scaleType, preference), [scaleType, preference])

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm text-slate-400">
        Key
      </label>
      <select
        id={id}
        value={tonic}
        onChange={(event) => setTonic(event.target.value as Tonic)}
        className="rounded-lg bg-slate-800 px-2 py-1.5 text-sm font-semibold ring-1 ring-white/10"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}
