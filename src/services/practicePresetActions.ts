import { useKeyboardStore } from '../stores/useKeyboardStore'
import { toMusicKeyConfig, useMusicStore } from '../stores/useMusicStore'
import { toPianoRangeConfig, usePianoStore } from '../stores/usePianoStore'
import { toDisplayConfig, useSettingsStore } from '../stores/useSettingsStore'
import type { PracticePreset } from '../types/practice'
import type { AppSettingsSnapshot } from '../types/settings'

/** Captures the current user settings across all configuration stores (no transient state). */
export function captureCurrentSettingsSnapshot(): AppSettingsSnapshot {
  return {
    keyConfig: toMusicKeyConfig(useMusicStore.getState()),
    keyboardConfig: { mapping: { ...useKeyboardStore.getState().mapping } },
    pianoRange: toPianoRangeConfig(usePianoStore.getState()),
    displayConfig: toDisplayConfig(useSettingsStore.getState()),
  }
}

/**
 * Applies a saved practice preset across all configuration stores together.
 * Does not touch `audioEngine` or transient `activeNotes`.
 */
export function applyPracticePreset(preset: PracticePreset): void {
  useMusicStore.getState().setMusicConfig(preset.keyConfig)
  useKeyboardStore.getState().setMapping(preset.keyboardConfig.mapping)
  usePianoStore.getState().setPianoRange(preset.pianoRange)
  useSettingsStore.getState().setDisplayConfig(preset.displayConfig)
}

/** Resets music, keyboard, piano range, and display settings to their defaults. */
export function resetAllPracticeSettings(): void {
  useMusicStore.getState().resetMusicSettings()
  useKeyboardStore.getState().resetMapping()
  usePianoStore.getState().resetPianoRange()
  useSettingsStore.getState().resetDisplaySettings()
}
