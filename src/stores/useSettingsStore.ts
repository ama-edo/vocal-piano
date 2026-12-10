import { create } from 'zustand'

/**
 * Basic display preferences. Kept in memory for Phase 1;
 * localStorage persistence is scheduled for Phase 3.
 */
export interface SettingsState {
  showNoteLabels: boolean
  showKeyboardHints: boolean
  setShowNoteLabels(value: boolean): void
  setShowKeyboardHints(value: boolean): void
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  showNoteLabels: true,
  showKeyboardHints: true,
  setShowNoteLabels: (showNoteLabels) => set({ showNoteLabels }),
  setShowKeyboardHints: (showKeyboardHints) => set({ showKeyboardHints }),
}))
