import { useMusicStore } from '../../stores/useMusicStore'
import type { AccidentalPreference } from '../../types/music'
import { SegmentedControl } from '../ui/SegmentedControl'

const OPTIONS = [
  { value: 'auto', label: 'Auto', title: 'Spell notes according to the key' },
  { value: 'sharp', label: '♯', title: 'Prefer sharps' },
  { value: 'flat', label: '♭', title: 'Prefer flats' },
] as const satisfies readonly { value: AccidentalPreference; label: string; title: string }[]

export function AccidentalSelector() {
  const preference = useMusicStore((state) => state.accidentalPreference)
  const setPreference = useMusicStore((state) => state.setAccidentalPreference)
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-slate-400">Spelling</span>
      <SegmentedControl<AccidentalPreference>
        label="Accidental spelling"
        value={preference}
        options={OPTIONS}
        onChange={setPreference}
      />
    </div>
  )
}
