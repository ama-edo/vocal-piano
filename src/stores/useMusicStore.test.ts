import { beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_MUSIC_SETTINGS,
  MUSIC_SETTINGS_STORAGE_KEY,
  sanitizeMusicSettings,
  useMusicStore,
} from './useMusicStore'

describe('useMusicStore', () => {
  beforeEach(() => {
    localStorage.clear()
    useMusicStore.setState(DEFAULT_MUSIC_SETTINGS)
  })

  it('sanitizes invalid or corrupt persisted settings back to defaults', () => {
    expect(sanitizeMusicSettings(null)).toEqual(DEFAULT_MUSIC_SETTINGS)
    expect(
      sanitizeMusicSettings({
        tonic: 'H',
        scaleType: 'harmonic-minor',
        minorSolfegeConvention: 'unknown',
        referenceDoMidi: 999,
        accidentalPreference: 'double',
      }),
    ).toEqual(DEFAULT_MUSIC_SETTINGS)
  })

  it('keeps valid persisted fields', () => {
    expect(
      sanitizeMusicSettings({
        tonic: 'G',
        scaleType: 'natural-minor',
        minorSolfegeConvention: 'do-based',
        referenceDoMidi: 67,
        accidentalPreference: 'flat',
      }),
    ).toEqual({
      tonic: 'G',
      scaleType: 'natural-minor',
      minorSolfegeConvention: 'do-based',
      referenceDoMidi: 67,
      accidentalPreference: 'flat',
    })
  })

  it('ignores out-of-range referenceDoMidi updates', () => {
    useMusicStore.getState().setReferenceDo(200)
    expect(useMusicStore.getState().referenceDoMidi).toBe(60)
    useMusicStore.getState().setReferenceDo(67)
    expect(useMusicStore.getState().referenceDoMidi).toBe(67)
  })

  it('persists updates to localStorage and resets cleanly', () => {
    useMusicStore.getState().setTonic('F#')
    useMusicStore.getState().setAccidentalPreference('flat')

    const saved = JSON.parse(localStorage.getItem(MUSIC_SETTINGS_STORAGE_KEY)!)
    expect(saved.state.tonic).toBe('F#')
    expect(saved.state.accidentalPreference).toBe('flat')

    useMusicStore.getState().resetMusicSettings()
    expect(useMusicStore.getState()).toMatchObject(DEFAULT_MUSIC_SETTINGS)
  })
})
