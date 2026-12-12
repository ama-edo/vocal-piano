import { useSettingsStore } from '../../stores/useSettingsStore'
import type { LabelDisplayMode } from '../../types/settings'
import { SegmentedControl } from '../ui/SegmentedControl'

const OPTIONS = [
  { value: 'both', label: 'Both', title: 'Show note name and solfege' },
  { value: 'note', label: 'Note', title: 'Show note name only (C, D, E)' },
  { value: 'solfege', label: 'Solfege', title: 'Show solfege only (Do, Re, Mi)' },
  { value: 'none', label: 'None', title: 'Hide note and solfege labels' },
] as const satisfies readonly { value: LabelDisplayMode; label: string; title: string }[]

/** Selects one of the 4 piano key label display modes (Phase 3 §5.1). */
export function NoteLabelSelector() {
  const mode = useSettingsStore((state) => state.labelDisplayMode)
  const setMode = useSettingsStore((state) => state.setLabelDisplayMode)

  return (
    <SegmentedControl<LabelDisplayMode>
      label="Note label display"
      value={mode}
      options={OPTIONS}
      onChange={setMode}
    />
  )
}
