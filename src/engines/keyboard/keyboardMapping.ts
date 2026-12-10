/**
 * Maps `KeyboardEvent.code` (physical key position, layout independent)
 * to MIDI note numbers.
 */
export type KeyboardMapping = Readonly<Record<string, number>>

/**
 * Temporary default mapping (Phase 1 brief §7): A row = white keys,
 * Q row = black keys, spanning C4–C5. Becomes customizable in Phase 3.
 */
export const DEFAULT_KEYBOARD_MAPPING: KeyboardMapping = {
  KeyA: 60, // C4
  KeyW: 61, // C#4
  KeyS: 62, // D4
  KeyE: 63, // D#4
  KeyD: 64, // E4
  KeyF: 65, // F4
  KeyT: 66, // F#4
  KeyG: 67, // G4
  KeyY: 68, // G#4
  KeyH: 69, // A4
  KeyU: 70, // A#4
  KeyJ: 71, // B4
  KeyK: 72, // C5
}

/** Human-readable label for a key code, e.g. "KeyA" → "A". */
export function getKeyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  return code
}

/** Inverse lookup used for on-key hints: MIDI → keyboard label. */
export function getKeyboardHints(mapping: KeyboardMapping): ReadonlyMap<number, string> {
  const hints = new Map<number, string>()
  for (const [code, midi] of Object.entries(mapping)) {
    if (!hints.has(midi)) hints.set(midi, getKeyLabel(code))
  }
  return hints
}
