import { create } from 'zustand'
import { DEFAULT_KEYBOARD_MAPPING } from '../engines/keyboard/keyboardMapping'
import {
  sanitizeKeyboardMapping,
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
  assignKey(code: string, midi: number): AssignKeyResult
  unassignKey(code: string): void
  unassignMidi(midi: number): void
  setMapping(mapping: KeyboardMapping): void
  resetMapping(): void
}

export const useKeyboardStore = create<KeyboardStoreState>()((set, get) => ({
  mapping: { ...DEFAULT_KEYBOARD_MAPPING },

  assignKey: (code, midi) => {
    const validation = validateKeyboardAssignment(code, midi)
    if (!validation.valid) return { ok: false, reason: validation.reason }

    const current = get().mapping
    const existingMidi = current[code]
    const replacedMidi =
      existingMidi !== undefined && existingMidi !== midi ? existingMidi : undefined

    set({ mapping: { ...current, [code]: midi } })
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

  setMapping: (mapping) => set({ mapping: sanitizeKeyboardMapping(mapping) }),

  resetMapping: () => set({ mapping: { ...DEFAULT_KEYBOARD_MAPPING } }),
}))
