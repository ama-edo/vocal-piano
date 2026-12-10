/** A single key on the virtual piano. */
export interface PianoKeyData {
  midi: number
  /** Sharp-spelled note name, e.g. "C#4". */
  noteName: string
  isBlack: boolean
  /**
   * For white keys: index among white keys.
   * For black keys: number of white keys to the left (the boundary it sits on).
   */
  whiteIndex: number
}

/** Inclusive MIDI range shown on the piano. */
export interface PianoRange {
  startMidi: number
  endMidi: number
}

/**
 * Identifies who is holding a note (e.g. "keyboard:KeyA", "pointer:3").
 * Lets several input sources hold the same note without stuck/duplicate audio.
 */
export type InputSourceId = string
