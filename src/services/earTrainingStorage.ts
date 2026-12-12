import {
  DEFAULT_EAR_TRAINING_STATS,
  type EarTrainingStats,
} from '../engines/training/EarTrainingEngine'
import {
  readVersionedStorage,
  STORAGE_KEYS,
  writeVersionedStorage,
} from './settingsStorage'

export const EAR_TRAINING_STORAGE_VERSION = 1

function nonNegativeInt(value: unknown, fallback: number = 0): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback
}

export function sanitizeEarTrainingStats(value: unknown): EarTrainingStats {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const intervalTotal = nonNegativeInt(data.intervalTotal)
  const intervalCorrect = Math.min(nonNegativeInt(data.intervalCorrect), intervalTotal)
  const chordTotal = nonNegativeInt(data.chordTotal)
  const chordCorrect = Math.min(nonNegativeInt(data.chordCorrect), chordTotal)
  const streak = nonNegativeInt(data.streak)
  const bestStreak = Math.max(nonNegativeInt(data.bestStreak), streak)
  return { intervalCorrect, intervalTotal, chordCorrect, chordTotal, streak, bestStreak }
}

export function loadEarTrainingStats(storage?: Storage): EarTrainingStats {
  return readVersionedStorage<EarTrainingStats>(STORAGE_KEYS.earTraining, {
    storage,
    version: EAR_TRAINING_STORAGE_VERSION,
    fallback: { ...DEFAULT_EAR_TRAINING_STATS },
    sanitize: sanitizeEarTrainingStats,
  })
}

export function saveEarTrainingStats(stats: EarTrainingStats, storage?: Storage): boolean {
  return writeVersionedStorage(
    STORAGE_KEYS.earTraining,
    stats,
    EAR_TRAINING_STORAGE_VERSION,
    storage,
  )
}
