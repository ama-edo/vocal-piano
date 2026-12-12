import type { KeyboardConfig } from './keyboard'
import type { MusicKeyConfig } from './music'
import type { DisplayConfig, PianoRangeConfig } from './settings'

/**
 * Saved group of music, keyboard, range, and display settings (Phase 3 §6.1).
 * Reuses existing Phase 1–3 configuration interfaces without duplication.
 */
export interface PracticePreset {
  id: string
  name: string
  description?: string
  keyConfig: MusicKeyConfig
  keyboardConfig: KeyboardConfig
  pianoRange: PianoRangeConfig
  displayConfig: DisplayConfig
  createdAt: string
  updatedAt: string
}

export interface CreatePracticePresetInput {
  name: string
  description?: string
  keyConfig: MusicKeyConfig
  keyboardConfig: KeyboardConfig
  pianoRange: PianoRangeConfig
  displayConfig: DisplayConfig
}

export interface UpdatePracticePresetInput {
  name?: string
  description?: string
}
