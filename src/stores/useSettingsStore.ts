import { create } from 'zustand'
import {
  DEFAULT_DISPLAY_CONFIG,
  displayModeFromFlags,
  displayModeShowsNotes,
  displayModeShowsSolfege,
  loadDisplayConfig,
  sanitizeDisplayConfig,
  saveDisplayConfig,
} from '../services/settingsStorage'
import type { DisplayConfig, LabelDisplayMode } from '../types/settings'

/**
 * Display customization store.
 * Maintains `labelDisplayMode` as the canonical mode alongside `showNoteLabels`
 * and `showSolfegeLabels` booleans for seamless compatibility with existing UI.
 */
export interface SettingsState extends DisplayConfig {
  showNoteLabels: boolean
  showSolfegeLabels: boolean
  setLabelDisplayMode(mode: LabelDisplayMode): void
  setShowNoteLabels(value: boolean): void
  setShowSolfegeLabels(value: boolean): void
  setShowKeyboardHints(value: boolean): void
  setDisplayConfig(config: DisplayConfig): void
  resetDisplaySettings(): void
}

function flagsForMode(mode: LabelDisplayMode) {
  return {
    labelDisplayMode: mode,
    showNoteLabels: displayModeShowsNotes(mode),
    showSolfegeLabels: displayModeShowsSolfege(mode),
  }
}

const initialDisplayConfig = loadDisplayConfig()

export const useSettingsStore = create<SettingsState>()((set) => ({
  ...flagsForMode(initialDisplayConfig.labelDisplayMode),
  showKeyboardHints: initialDisplayConfig.showKeyboardHints,

  setLabelDisplayMode: (mode) => set(flagsForMode(mode)),

  setShowNoteLabels: (showNoteLabels) =>
    set((state) => flagsForMode(displayModeFromFlags(showNoteLabels, state.showSolfegeLabels))),

  setShowSolfegeLabels: (showSolfegeLabels) =>
    set((state) => flagsForMode(displayModeFromFlags(state.showNoteLabels, showSolfegeLabels))),

  setShowKeyboardHints: (showKeyboardHints) => set({ showKeyboardHints }),

  setDisplayConfig: (config) => {
    const clean = sanitizeDisplayConfig(config)
    set({
      ...flagsForMode(clean.labelDisplayMode),
      showKeyboardHints: clean.showKeyboardHints,
    })
  },

  resetDisplaySettings: () =>
    set({
      ...flagsForMode(DEFAULT_DISPLAY_CONFIG.labelDisplayMode),
      showKeyboardHints: DEFAULT_DISPLAY_CONFIG.showKeyboardHints,
    }),
}))

export function toDisplayConfig(
  state: Pick<SettingsState, 'labelDisplayMode' | 'showKeyboardHints'>,
): DisplayConfig {
  return {
    labelDisplayMode: state.labelDisplayMode,
    showKeyboardHints: state.showKeyboardHints,
  }
}

useSettingsStore.subscribe((state, previous) => {
  if (
    state.labelDisplayMode !== previous.labelDisplayMode ||
    state.showKeyboardHints !== previous.showKeyboardHints
  ) {
    saveDisplayConfig(toDisplayConfig(state))
  }
})
