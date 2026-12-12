import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { DEFAULT_MUSIC_KEY_CONFIG } from '../engines/music/key'
import { isValidMidi } from '../engines/music/midi'
import type {
  AccidentalPreference,
  MinorSolfegeConvention,
  MusicKeyConfig,
  ScaleType,
  Tonic,
} from '../types/music'
import {
  ACCIDENTAL_PREFERENCES,
  MINOR_SOLFEGE_CONVENTIONS,
  SCALE_TYPES,
  TONICS,
} from '../types/music'

export const MUSIC_SETTINGS_STORAGE_KEY = 'vocal-piano:music-settings'

/** Configuration only — calculations live in the Music Engine. */
export interface MusicSettings {
  tonic: Tonic
  scaleType: ScaleType
  minorSolfegeConvention: MinorSolfegeConvention
  referenceDoMidi: number
  accidentalPreference: AccidentalPreference
}

export interface MusicSettingsState extends MusicSettings {
  setTonic(tonic: Tonic): void
  setScaleType(scaleType: ScaleType): void
  setMinorSolfegeConvention(convention: MinorSolfegeConvention): void
  setReferenceDo(midi: number): void
  setAccidentalPreference(preference: AccidentalPreference): void
  resetMusicSettings(): void
}

export const DEFAULT_MUSIC_SETTINGS: MusicSettings = {
  tonic: DEFAULT_MUSIC_KEY_CONFIG.tonic,
  scaleType: DEFAULT_MUSIC_KEY_CONFIG.scaleType,
  minorSolfegeConvention: DEFAULT_MUSIC_KEY_CONFIG.minorSolfegeConvention,
  referenceDoMidi: DEFAULT_MUSIC_KEY_CONFIG.referenceDoMidi,
  accidentalPreference: DEFAULT_MUSIC_KEY_CONFIG.accidentalPreference,
}

function oneOf<T extends string>(values: readonly T[], value: unknown, fallback: T): T {
  return values.includes(value as T) ? (value as T) : fallback
}

/** Validates persisted data so corrupt/old localStorage never breaks the app. */
export function sanitizeMusicSettings(value: unknown): MusicSettings {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const d = DEFAULT_MUSIC_SETTINGS
  return {
    tonic: oneOf(TONICS, data.tonic, d.tonic),
    scaleType: oneOf(SCALE_TYPES, data.scaleType, d.scaleType),
    minorSolfegeConvention: oneOf(
      MINOR_SOLFEGE_CONVENTIONS,
      data.minorSolfegeConvention,
      d.minorSolfegeConvention,
    ),
    referenceDoMidi:
      typeof data.referenceDoMidi === 'number' && isValidMidi(data.referenceDoMidi)
        ? data.referenceDoMidi
        : d.referenceDoMidi,
    accidentalPreference: oneOf(
      ACCIDENTAL_PREFERENCES,
      data.accidentalPreference,
      d.accidentalPreference,
    ),
  }
}

export const useMusicStore = create<MusicSettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_MUSIC_SETTINGS,
      setTonic: (tonic) => set({ tonic }),
      setScaleType: (scaleType) => set({ scaleType }),
      setMinorSolfegeConvention: (minorSolfegeConvention) => set({ minorSolfegeConvention }),
      setReferenceDo: (referenceDoMidi) => {
        if (isValidMidi(referenceDoMidi)) set({ referenceDoMidi })
      },
      setAccidentalPreference: (accidentalPreference) => set({ accidentalPreference }),
      resetMusicSettings: () => set({ ...DEFAULT_MUSIC_SETTINGS }),
    }),
    {
      name: MUSIC_SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Persist preferences only (never active notes or functions).
      partialize: (state): MusicSettings => ({
        tonic: state.tonic,
        scaleType: state.scaleType,
        minorSolfegeConvention: state.minorSolfegeConvention,
        referenceDoMidi: state.referenceDoMidi,
        accidentalPreference: state.accidentalPreference,
      }),
      merge: (persisted, current) => ({ ...current, ...sanitizeMusicSettings(persisted) }),
    },
  ),
)

export function toMusicKeyConfig(settings: MusicSettings): MusicKeyConfig {
  return {
    tonic: settings.tonic,
    scaleType: settings.scaleType,
    referenceDoMidi: settings.referenceDoMidi,
    accidentalPreference: settings.accidentalPreference,
    minorSolfegeConvention: settings.minorSolfegeConvention,
  }
}
