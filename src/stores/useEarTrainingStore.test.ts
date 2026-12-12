import { beforeEach, describe, expect, it } from 'vitest'
import { STORAGE_KEYS } from '../services/settingsStorage'
import { useEarTrainingStore } from './useEarTrainingStore'

describe('useEarTrainingStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useEarTrainingStore.getState().resetStats()
  })

  it('tracks interval and chord attempts, streaks, and persists to localStorage', () => {
    useEarTrainingStore.getState().recordIntervalAttempt(true)
    useEarTrainingStore.getState().recordChordAttempt(true)
    useEarTrainingStore.getState().recordIntervalAttempt(false)

    expect(useEarTrainingStore.getState().stats).toEqual({
      intervalCorrect: 1,
      intervalTotal: 2,
      chordCorrect: 1,
      chordTotal: 1,
      streak: 0,
      bestStreak: 2,
    })

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.earTraining)!)
    expect(saved.data.bestStreak).toBe(2)

    useEarTrainingStore.getState().resetStats()
    expect(useEarTrainingStore.getState().stats.intervalTotal).toBe(0)
  })
})
