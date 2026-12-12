import { useSyncExternalStore } from 'react'
import type { PlaybackSnapshot } from '../engines/playback/PlaybackEngine'
import { playbackEngine } from '../runtime/pianoRuntime'

const subscribe = (listener: () => void) => playbackEngine.subscribe(listener)
const getSnapshot = () => playbackEngine.getSnapshot()

/** Subscribes React UI to the framework-independent PlaybackEngine snapshot. */
export function usePlaybackEngine(): PlaybackSnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
