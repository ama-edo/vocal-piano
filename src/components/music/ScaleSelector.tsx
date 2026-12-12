import { SCALE_TYPE_LABELS } from '../../engines/music/scale'
import { useMusicStore } from '../../stores/useMusicStore'
import type { ScaleType } from '../../types/music'
import { SCALE_TYPES } from '../../types/music'
import { SegmentedControl } from '../ui/SegmentedControl'

const OPTIONS = SCALE_TYPES.map((value) => ({
  value,
  label: value === 'major' ? 'Major' : 'Minor',
  title: SCALE_TYPE_LABELS[value],
}))

export function ScaleSelector() {
  const scaleType = useMusicStore((state) => state.scaleType)
  const setScaleType = useMusicStore((state) => state.setScaleType)
  return (
    <SegmentedControl<ScaleType>
      label="Scale"
      value={scaleType}
      options={OPTIONS}
      onChange={setScaleType}
    />
  )
}
