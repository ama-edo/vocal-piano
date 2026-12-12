import { RotateCcw } from 'lucide-react'
import { DEFAULT_DISPLAY_CONFIG } from '../../services/settingsStorage'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { NoteLabelSelector } from './NoteLabelSelector'

/**
 * Display customization panel (Phase 3.4).
 * Controls key label mode (Both / Note / Solfege / None), keyboard hints
 * visibility, and reset to defaults.
 */
export function DisplaySettings() {
  const labelDisplayMode = useSettingsStore((state) => state.labelDisplayMode)
  const showKeyboardHints = useSettingsStore((state) => state.showKeyboardHints)
  const setShowKeyboardHints = useSettingsStore((state) => state.setShowKeyboardHints)
  const resetDisplaySettings = useSettingsStore((state) => state.resetDisplaySettings)

  const isDefault =
    labelDisplayMode === DEFAULT_DISPLAY_CONFIG.labelDisplayMode &&
    showKeyboardHints === DEFAULT_DISPLAY_CONFIG.showKeyboardHints

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span className="block text-xs font-medium text-slate-400">Key labels</span>
        <NoteLabelSelector />
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-200">
        <span>Show keyboard keys</span>
        <input
          type="checkbox"
          checked={showKeyboardHints}
          onChange={(event) => setShowKeyboardHints(event.target.checked)}
          className="size-4 accent-sky-400"
        />
      </label>

      <div className="flex justify-end border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={resetDisplaySettings}
          disabled={isDefault}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-700/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          <span>Reset display</span>
        </button>
      </div>
    </div>
  )
}
