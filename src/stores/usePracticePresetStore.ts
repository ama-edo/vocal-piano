import { create } from 'zustand'
import { loadPracticePresets, savePracticePresets } from '../services/practicePresetStorage'
import {
  sanitizeDisplayConfig,
  sanitizeKeyboardConfig,
  sanitizeMusicKeyConfig,
  sanitizePianoRangeConfig,
} from '../services/settingsStorage'
import type {
  CreatePracticePresetInput,
  PracticePreset,
  UpdatePracticePresetInput,
} from '../types/practice'

function generatePresetId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `preset-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export interface PracticePresetStoreState {
  presets: PracticePreset[]
  createPreset(input: CreatePracticePresetInput): PracticePreset | null
  updatePreset(id: string, updates: UpdatePracticePresetInput): PracticePreset | null
  deletePreset(id: string): void
  setPresets(presets: PracticePreset[]): void
}

export const usePracticePresetStore = create<PracticePresetStoreState>()((set, get) => ({
  presets: loadPracticePresets(),

  createPreset: (input) => {
    const name = input.name.trim()
    if (!name) return null

    const now = new Date().toISOString()
    const description = input.description?.trim()
    const preset: PracticePreset = {
      id: generatePresetId(),
      name,
      ...(description ? { description } : {}),
      keyConfig: sanitizeMusicKeyConfig(input.keyConfig),
      keyboardConfig: sanitizeKeyboardConfig(input.keyboardConfig),
      pianoRange: sanitizePianoRangeConfig(input.pianoRange),
      displayConfig: sanitizeDisplayConfig(input.displayConfig),
      createdAt: now,
      updatedAt: now,
    }

    set((state) => ({ presets: [...state.presets, preset] }))
    return preset
  },

  updatePreset: (id, updates) => {
    const existing = get().presets.find((preset) => preset.id === id)
    if (!existing) return null

    const nextName = updates.name !== undefined ? updates.name.trim() : existing.name
    if (!nextName) return null

    const nextDescription =
      updates.description !== undefined ? updates.description.trim() : existing.description

    const updated: PracticePreset = {
      ...existing,
      name: nextName,
      updatedAt: new Date().toISOString(),
    }
    if (nextDescription) {
      updated.description = nextDescription
    } else {
      delete updated.description
    }

    set((state) => ({
      presets: state.presets.map((preset) => (preset.id === id ? updated : preset)),
    }))
    return updated
  },

  deletePreset: (id) =>
    set((state) => ({
      presets: state.presets.filter((preset) => preset.id !== id),
    })),

  setPresets: (presets) => set({ presets: [...presets] }),
}))

usePracticePresetStore.subscribe((state, previous) => {
  if (state.presets !== previous.presets) {
    savePracticePresets(state.presets)
  }
})
