import { RotateCcw } from 'lucide-react'

export interface KeyboardMappingResetProps {
  disabled: boolean
  onReset(): void
}

export function KeyboardMappingReset({ disabled, onReset }: KeyboardMappingResetProps) {
  return (
    <button
      type="button"
      onClick={onReset}
      disabled={disabled}
      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-white/10 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <RotateCcw className="size-3.5" aria-hidden />
      <span>Reset to default</span>
    </button>
  )
}
