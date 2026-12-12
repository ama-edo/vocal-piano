import type { KeyboardConfig } from './keyboard'
import type { MusicKeyConfig } from './music'

/** Label visibility modes for piano keys (Phase 3 §5.1). */
export const LABEL_DISPLAY_MODES = ['both', 'note', 'solfege', 'none'] as const
export type LabelDisplayMode = (typeof LABEL_DISPLAY_MODES)[number]

/** Display customization settings. */
export interface DisplayConfig {
  labelDisplayMode: LabelDisplayMode
  showKeyboardHints: boolean
}

/**
 * Visible piano octave range (C-to-C boundaries, e.g. startOctave 3, endOctave 6 → C3–C6).
 * `endOctave` must be strictly greater than `startOctave`.
 */
export interface PianoRangeConfig {
  startOctave: number
  endOctave: number
}

/**
 * Unified snapshot of all user-configurable settings.
 * Excludes transient runtime state (active notes, audio loading status).
 */
export interface AppSettingsSnapshot {
  keyConfig: MusicKeyConfig
  keyboardConfig: KeyboardConfig
  pianoRange: PianoRangeConfig
  displayConfig: DisplayConfig
}
