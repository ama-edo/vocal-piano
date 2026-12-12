import { useMusicStore } from '../../stores/useMusicStore'
import type { MinorSolfegeConvention } from '../../types/music'
import { SegmentedControl } from '../ui/SegmentedControl'

const OPTIONS = [
  { value: 'la-based', label: 'La-based', title: 'Minor tonic is sung as La' },
  { value: 'do-based', label: 'Do-based', title: 'Minor tonic is sung as Do' },
] as const satisfies readonly { value: MinorSolfegeConvention; label: string; title: string }[]

/** Minor solfege convention. Major keys always use Do = tonic, so it is disabled there. */
export function SolfegeSelector() {
  const convention = useMusicStore((state) => state.minorSolfegeConvention)
  const scaleType = useMusicStore((state) => state.scaleType)
  const setConvention = useMusicStore((state) => state.setMinorSolfegeConvention)
  const disabled = scaleType === 'major'

  return (
    <div className="flex items-center gap-2" title={disabled ? 'Applies to minor keys' : undefined}>
      <span className="text-sm text-slate-400">Minor solfege</span>
      <SegmentedControl<MinorSolfegeConvention>
        label="Minor solfege convention"
        value={convention}
        options={OPTIONS}
        onChange={setConvention}
        disabled={disabled}
      />
    </div>
  )
}
