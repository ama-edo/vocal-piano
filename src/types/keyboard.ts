/**
 * Keyboard customization data models (Phase 3.1).
 * Uses `KeyboardEvent.code` (physical key position) mapped to MIDI note numbers.
 */

/** Maps `KeyboardEvent.code` (e.g. "KeyA") to a MIDI note number (e.g. 60). */
export type KeyboardMapping = Readonly<Record<string, number>>

export interface KeyboardConfig {
  mapping: KeyboardMapping
}

export interface KeyboardMappingConflict {
  code: string
  existingMidi: number
  requestedMidi: number
}

export type KeyboardKeyValidationError = 'unsupported-key' | 'invalid-midi'

export type KeyboardKeyValidationResult =
  | { valid: true }
  | { valid: false; reason: KeyboardKeyValidationError }
