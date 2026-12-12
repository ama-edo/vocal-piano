import { create } from 'zustand'

/**
 * Basic display preferences. Kept in memory for now;
 * persistence of display settings is scheduled for Phase 3.
 */
export interface SettingsState {
  showNoteLabels: boolean
  showSolfegeLabels: boolean
  showKeyboardHints: boolean
  setShowNoteLabels(value: boolean): void
  setShowSolfegeLabels(value: boolean): void
  setShowKeyboardHints(value: boolean): void
}

export const useSettingsStore = create<SettingsState>()((set) => ({
  showNoteLabels: true,
  showSolfegeLabels: true,
  showKeyboardHints: true,
  setShowNoteLabels: (showNoteLabels) => set({ showNoteLabels }),
  setShowSolfegeLabels: (showSolfegeLabels) => set({ showSolfegeLabels }),
  setShowKeyboardHints: (showKeyboardHints) => set({ showKeyboardHints }),
}))
