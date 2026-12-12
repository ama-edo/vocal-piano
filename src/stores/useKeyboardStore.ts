import { create } from 'zustand'
import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import {
  loadKeyboardConfig,
  sanitizeKeyboardMapping,
  saveKeyboardConfig,
  validateKeyboardAssignment,
} from '../services/settingsStorage'
import type {
  KeyboardKeyValidationError,
  KeyboardMapping,
} from '../types/keyboard'

export type AssignKeyResult =
  | { ok: true; replacedMidi?: number }
  | { ok: false; reason: KeyboardKeyValidationError }

export interface KeyboardStoreState {
  mapping: KeyboardMapping
  /** Transient UI flag: pauses piano playback while capturing a new key binding. */
  isCapturingKey: boolean
  assignKey(code: string, midi: number): AssignKeyResult
  replaceKeyAssignment(previousCode: string | null, newCode: string, midi: number): AssignKeyResult
  unassignKey(code: string): void
  unassignMidi(midi: number): void
  setMapping(mapping: KeyboardMapping): void
  setCapturingKey(capturing: boolean): void
  resetMapping(): void
}

export const useKeyboardStore = create<KeyboardStoreState>()((set, get) => ({
  mapping: loadKeyboardConfig().mapping,
  isCapturingKey: false,

  assignKey: (code, midi) => get().replaceKeyAssignment(null, code, midi),

  replaceKeyAssignment: (previousCode, newCode, midi) => {
    const validation = validateKeyboardAssignment(newCode, midi)
    if (!validation.valid) return { ok: false, reason: validation.reason }

    const current = get().mapping
    const existingMidi = current[newCode]
    const replacedMidi =
      existingMidi !== undefined && existingMidi !== midi ? existingMidi : undefined

    const next: Record<string, number> = { ...current }
    if (previousCode && previousCode !== newCode) {
      delete next[previousCode]
    }
    next[newCode] = midi

    set({ mapping: next })
    return replacedMidi !== undefined ? { ok: true, replacedMidi } : { ok: true }
  },

  unassignKey: (code) =>
    set((state) => {
      if (!(code in state.mapping)) return state
      const next = { ...state.mapping }
      delete next[code]
      return { mapping: next }
    }),

  unassignMidi: (midi) =>
    set((state) => {
      const entries = Object.entries(state.mapping).filter(([, value]) => value !== midi)
      if (entries.length === Object.keys(state.mapping).length) return state
      return { mapping: Object.fromEntries(entries) }
    }),

  setMapping: (mapping) =>
    set((state) => {
      const next = sanitizeKeyboardMapping(mapping)
      const currentKeys = Object.keys(state.mapping)
      const nextKeys = Object.keys(next)
      if (
        currentKeys.length === nextKeys.length &&
        nextKeys.every((code) => state.mapping[code] === next[code])
      ) {
        return state
      }
      return { mapping: next }
    }),

  setCapturingKey: (isCapturingKey) => set({ isCapturingKey }),

  resetMapping: () => set({ mapping: { ...DEFAULT_KEYBOARD_MAPPING } }),
}))

// Persist only the keyboard mapping; never persist transient `isCapturingKey`.
useKeyboardStore.subscribe((state, previous) => {
  if (state.mapping !== previous.mapping) {
    saveKeyboardConfig({ mapping: state.mapping })
  }
})
