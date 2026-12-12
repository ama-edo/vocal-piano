import { useMemo } from 'react'
import { resolveKey } from '../engines/music/key'
import { toMusicKeyConfig, useMusicStore } from '../stores/useMusicStore'
import type { ResolvedKey } from '../types/music'

/** Resolved key for the current music settings, recalculated only when they change. */
export function useResolvedKey(): ResolvedKey {
  const tonic = useMusicStore((state) => state.tonic)
  const scaleType = useMusicStore((state) => state.scaleType)
  const minorSolfegeConvention = useMusicStore((state) => state.minorSolfegeConvention)
  const referenceDoMidi = useMusicStore((state) => state.referenceDoMidi)
  const accidentalPreference = useMusicStore((state) => state.accidentalPreference)

  return useMemo(
    () =>
      resolveKey(
        toMusicKeyConfig({
          tonic,
          scaleType,
          minorSolfegeConvention,
          referenceDoMidi,
          accidentalPreference,
        }),
      ),
    [tonic, scaleType, minorSolfegeConvention, referenceDoMidi, accidentalPreference],
  )
}
