import { create } from 'zustand'
import { loadRecordings, sanitizePianoRecording, saveRecordings } from '../services/recordingStorage'
import type { PianoNoteEvent, PianoRecording } from '../types/recording'

function generateRecordingId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `rec-${crypto.randomUUID()}`
  }
  return `rec-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export interface RecordingStoreState {
  recordings: PianoRecording[]
  /** Transient selection — never persisted. */
  selectedRecordingId: string | null

  saveRecording(name: string, durationMs: number, events: PianoNoteEvent[]): PianoRecording | null
  renameRecording(id: string, name: string): PianoRecording | null
  deleteRecording(id: string): void
  selectRecording(id: string | null): void
  setRecordings(recordings: PianoRecording[]): void
}

export const useRecordingStore = create<RecordingStoreState>()((set, get) => ({
  recordings: loadRecordings(),
  selectedRecordingId: null,

  saveRecording: (name, durationMs, events) => {
    const trimmed = name.trim()
    if (!trimmed || events.length === 0) return null

    const now = new Date().toISOString()
    const clean = sanitizePianoRecording({
      id: generateRecordingId(),
      name: trimmed,
      createdAt: now,
      updatedAt: now,
      durationMs,
      events,
    })
    if (!clean) return null

    set((state) => ({
      recordings: [clean, ...state.recordings],
      selectedRecordingId: clean.id,
    }))
    return clean
  },

  renameRecording: (id, name) => {
    const trimmed = name.trim()
    if (!trimmed) return null
    const existing = get().recordings.find((r) => r.id === id)
    if (!existing) return null

    const updated: PianoRecording = {
      ...existing,
      name: trimmed,
      updatedAt: new Date().toISOString(),
    }
    set((state) => ({
      recordings: state.recordings.map((r) => (r.id === id ? updated : r)),
    }))
    return updated
  },

  deleteRecording: (id) =>
    set((state) => ({
      recordings: state.recordings.filter((r) => r.id !== id),
      selectedRecordingId: state.selectedRecordingId === id ? null : state.selectedRecordingId,
    })),

  selectRecording: (selectedRecordingId) => set({ selectedRecordingId }),

  setRecordings: (recordings) => set({ recordings: [...recordings] }),
}))

// Persist recordings only; never persist transient selection.
useRecordingStore.subscribe((state, previous) => {
  if (state.recordings !== previous.recordings) {
    saveRecordings(state.recordings)
  }
})
