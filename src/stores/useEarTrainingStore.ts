import { create } from 'zustand'
import {
  DEFAULT_EAR_TRAINING_STATS,
  type EarTrainingStats,
} from '../engines/training/EarTrainingEngine'
import { loadEarTrainingStats, saveEarTrainingStats } from '../services/earTrainingStorage'

export interface EarTrainingStoreState {
  stats: EarTrainingStats
  recordIntervalAttempt(correct: boolean): void
  recordChordAttempt(correct: boolean): void
  resetStats(): void
}

export const useEarTrainingStore = create<EarTrainingStoreState>()((set) => ({
  stats: loadEarTrainingStats(),

  recordIntervalAttempt: (correct) =>
    set((state) => {
      const nextStreak = correct ? state.stats.streak + 1 : 0
      return {
        stats: {
          ...state.stats,
          intervalTotal: state.stats.intervalTotal + 1,
          intervalCorrect: state.stats.intervalCorrect + (correct ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(state.stats.bestStreak, nextStreak),
        },
      }
    }),

  recordChordAttempt: (correct) =>
    set((state) => {
      const nextStreak = correct ? state.stats.streak + 1 : 0
      return {
        stats: {
          ...state.stats,
          chordTotal: state.stats.chordTotal + 1,
          chordCorrect: state.stats.chordCorrect + (correct ? 1 : 0),
          streak: nextStreak,
          bestStreak: Math.max(state.stats.bestStreak, nextStreak),
        },
      }
    }),

  resetStats: () => set({ stats: { ...DEFAULT_EAR_TRAINING_STATS } }),
}))

useEarTrainingStore.subscribe((state, previous) => {
  if (state.stats !== previous.stats) {
    saveEarTrainingStats(state.stats)
  }
})
