import { SCALE_TYPE_LABELS } from '../engines/music/scale'
import { spelledNoteToString } from '../engines/music/spelling'
import type { PianoKeyMusicInfo, ResolvedKey } from '../types/music'

/** "G Major", "C# Natural Minor" … */
export function formatKeyName(key: ResolvedKey): string {
  return `${spelledNoteToString(key.tonic)} ${SCALE_TYPE_LABELS[key.scaleType]}`
}

/** Scale as display text, e.g. "G A B C D E F#". */
export function formatScale(key: ResolvedKey): string {
  return key.scale.map(spelledNoteToString).join(' ')
}

/** Human-readable octave position: "normal octave", "1 octave below", "2 octaves above". */
export function describeOctavePosition(position: number): string {
  if (position === 0) return 'normal octave'
  const count = Math.abs(position)
  return `${count} octave${count > 1 ? 's' : ''} ${position < 0 ? 'below' : 'above'}`
}

/** Accessible description of a key's musical meaning, e.g. "Mi, normal octave". */
export function describeMusicInfo(info: PianoKeyMusicInfo): string {
  const chromatic = info.isDiatonic ? '' : ', chromatic'
  return `${info.solfege}, ${describeOctavePosition(info.octavePosition)}${chromatic}`
}

/** Formats milliseconds as MM:SS.t, e.g. 4250 → "00:04.3". */
export function formatDurationMs(ms: number): string {
  const totalSeconds = Math.max(0, ms) / 1000
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`
}
