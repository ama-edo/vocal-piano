import { useSyncExternalStore } from 'react'
import { vocalPitchEngine } from '../runtime/pianoRuntime'
import type { VocalPitchSnapshot } from '../types/vocal'

const subscribe = (listener: () => void) => vocalPitchEngine.subscribe(listener)
const getSnapshot = () => vocalPitchEngine.getSnapshot()

/** Subscribes React UI to the framework-independent VocalPitchEngine snapshot. */
export function useVocalPitchEngine(): VocalPitchSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
