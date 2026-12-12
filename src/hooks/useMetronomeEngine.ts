import { useSyncExternalStore } from 'react'
import type { MetronomeSnapshot } from '../engines/metronome/MetronomeEngine'
import { metronomeEngine } from '../runtime/pianoRuntime'

const subscribe = (listener: () => void) => metronomeEngine.subscribe(listener)
const getSnapshot = () => metronomeEngine.getSnapshot()

/** Subscribes React UI to the framework-independent MetronomeEngine snapshot. */
export function useMetronomeEngine(): MetronomeSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
