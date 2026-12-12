import { useSyncExternalStore } from 'react'
import { pianoRecordingEngine, recordingPlaybackEngine } from '../runtime/pianoRuntime'
import type { RecordingPlaybackSnapshot, RecordingSnapshot } from '../types/recording'

const subscribeRec = (listener: () => void) => pianoRecordingEngine.subscribe(listener)
const getRecSnapshot = () => pianoRecordingEngine.getSnapshot()

const subscribePlay = (listener: () => void) => recordingPlaybackEngine.subscribe(listener)
const getPlaySnapshot = () => recordingPlaybackEngine.getSnapshot()

export function usePianoRecording(): RecordingSnapshot {
  return useSyncExternalStore(subscribeRec, getRecSnapshot, getRecSnapshot)
}

export function useRecordingPlayback(): RecordingPlaybackSnapshot {
  return useSyncExternalStore(subscribePlay, getPlaySnapshot, getPlaySnapshot)
}
