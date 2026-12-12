import { describe, expect, it } from 'vitest'
import type { MusicKeyConfig, Tonic } from '../../types/music'
import { TONICS } from '../../types/music'
import { DEFAULT_MUSIC_KEY_CONFIG, getPianoKeyMusicInfo, getReferenceDoOptions, resolveKey } from './key'
import { noteNameToMidi } from './midi'
import { getOctavePosition, snapReferenceDo } from './octave'
import { getScaleSolfege } from './solfege'

function keyOf(overrides: Partial<MusicKeyConfig>) {
  return resolveKey({ ...DEFAULT_MUSIC_KEY_CONFIG, ...overrides })
}

function info(note: string, overrides: Partial<MusicKeyConfig>) {
  return getPianoKeyMusicInfo(noteNameToMidi(note), keyOf(overrides))
}

const G_MAJOR: Partial<MusicKeyConfig> = { tonic: 'G', referenceDoMidi: noteNameToMidi('G4') }

describe('movable Do solfege', () => {
  it('C Major maps C to Do', () => {
    expect(info('C4', { tonic: 'C' }).solfege).toBe('Do')
  })

  it('G Major maps G to Do, B to Mi and F# to Si', () => {
    expect(info('G4', G_MAJOR).solfege).toBe('Do')
    expect(info('B4', G_MAJOR).solfege).toBe('Mi')
    expect(info('F#4', G_MAJOR).solfege).toBe('Si')
  })

  it('maps the full G major scale', () => {
    const key = keyOf(G_MAJOR)
    expect(getScaleSolfege(key.scale, { doNote: key.doNote, convention: 'major' })).toEqual([
      'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si',
    ])
  })

  it('matches the brief example: MIDI 71 in G major with Do = G4', () => {
    const result = getPianoKeyMusicInfo(71, keyOf(G_MAJOR))
    expect(result).toMatchObject({
      noteName: 'B4',
      solfege: 'Mi',
      degree: 3,
      numericNotation: 3,
      octavePosition: 0,
      isDiatonic: true,
    })
  })

  it('Do follows every one of the 12 tonics', () => {
    for (const tonic of TONICS) {
      const key = keyOf({ tonic })
      expect(getPianoKeyMusicInfo(60 + key.tonic.pitchClass, key)).toMatchObject({
        solfege: 'Do',
        degree: 1,
        isTonic: true,
      })
    }
  })
})

describe('minor solfege conventions', () => {
  const A_MINOR: Partial<MusicKeyConfig> = { tonic: 'A', scaleType: 'natural-minor' }

  it('A Natural Minor supports La-based solfege', () => {
    const key = keyOf({ ...A_MINOR, minorSolfegeConvention: 'la-based' })
    expect(key.doNote.letter).toBe('C')
    expect(getScaleSolfege(key.scale, { doNote: key.doNote, convention: 'la-based' })).toEqual([
      'La', 'Ti', 'Do', 'Re', 'Mi', 'Fa', 'Sol',
    ])
    // Numeric notation follows Do: A = 6.
    expect(getPianoKeyMusicInfo(69, key)).toMatchObject({ numericNotation: 6, degree: 1 })
  })

  it('A Natural Minor supports Do-based solfege', () => {
    const key = keyOf({ ...A_MINOR, minorSolfegeConvention: 'do-based' })
    expect(getScaleSolfege(key.scale, { doNote: key.doNote, convention: 'do-based' })).toEqual([
      'Do', 'Re', 'Me', 'Fa', 'Sol', 'Le', 'Te',
    ])
    expect(getPianoKeyMusicInfo(69, key)).toMatchObject({ numericNotation: 1, degree: 1 })
  })

  it('the two conventions give different results for the same note', () => {
    expect(info('A4', { ...A_MINOR, minorSolfegeConvention: 'la-based' }).solfege).toBe('La')
    expect(info('A4', { ...A_MINOR, minorSolfegeConvention: 'do-based' }).solfege).toBe('Do')
  })

  it('major keys ignore the minor convention', () => {
    expect(info('C4', { tonic: 'C', minorSolfegeConvention: 'do-based' }).solfege).toBe('Do')
    expect(info('B4', { tonic: 'C', minorSolfegeConvention: 'la-based' }).solfege).toBe('Si')
  })
})

describe('chromatic notes', () => {
  it('identifies diatonic vs chromatic notes in C major', () => {
    const key = keyOf({ tonic: 'C' })
    const chromatic = Array.from({ length: 12 }, (_, pc) => getPianoKeyMusicInfo(60 + pc, key))
      .filter((note) => !note.isDiatonic)
      .map((note) => note.pitchClass)
    expect(chromatic).toEqual([1, 3, 6, 8, 10])
  })

  it('auto spelling in C major uses Di Ri Fi Si and Te', () => {
    const key = keyOf({ tonic: 'C' })
    const names = [61, 63, 66, 68, 70].map((midi) => getPianoKeyMusicInfo(midi, key))
    expect(names.map((n) => n.pitchName)).toEqual(['C#', 'D#', 'F#', 'G#', 'Bb'])
    expect(names.map((n) => n.solfege)).toEqual(['Di', 'Ri', 'Fi', 'Si', 'Te'])
    expect(names.map((n) => n.alteration)).toEqual([1, 1, 1, 1, -1])
  })

  it('sharp preference raises, flat preference lowers', () => {
    const sharp = [61, 63, 66, 68, 70].map((m) => getPianoKeyMusicInfo(m, keyOf({ accidentalPreference: 'sharp' })))
    const flat = [61, 63, 66, 68, 70].map((m) => getPianoKeyMusicInfo(m, keyOf({ accidentalPreference: 'flat' })))
    expect(sharp.map((n) => `${n.pitchName}:${n.solfege}`)).toEqual([
      'C#:Di', 'D#:Ri', 'F#:Fi', 'G#:Si', 'A#:Li',
    ])
    expect(flat.map((n) => `${n.pitchName}:${n.solfege}`)).toEqual([
      'Db:Ra', 'Eb:Me', 'Gb:Se', 'Ab:Le', 'Bb:Te',
    ])
    expect(flat.every((n) => n.alteration === -1 && !n.isDiatonic)).toBe(true)
  })

  it('flat keys spell chromatic notes as lowered degrees (auto)', () => {
    const key = keyOf({ tonic: 'F' })
    expect(getPianoKeyMusicInfo(61, key)).toMatchObject({ pitchName: 'Db', solfege: 'Le' })
  })

  it('auto spelling avoids awkward accidentals in sharp keys', () => {
    // B major: C natural is spelled C (Ra), not B#.
    const key = keyOf({ tonic: 'B' })
    expect(getPianoKeyMusicInfo(60, key)).toMatchObject({ pitchName: 'C', solfege: 'Ra' })
  })

  it('A minor la-based: G# is Si (raised Sol)', () => {
    const key = keyOf({ tonic: 'A', scaleType: 'natural-minor', minorSolfegeConvention: 'la-based' })
    expect(getPianoKeyMusicInfo(68, key)).toMatchObject({
      pitchName: 'G#',
      solfege: 'Si',
      isDiatonic: false,
      alteration: 1,
      degree: 7,
    })
  })

  it('every pitch class gets a spelling and solfege in all 24 keys and preferences', () => {
    for (const tonic of TONICS as readonly Tonic[]) {
      for (const scaleType of ['major', 'natural-minor'] as const) {
        for (const accidentalPreference of ['auto', 'sharp', 'flat'] as const) {
          const key = keyOf({ tonic, scaleType, accidentalPreference })
          const notes = Array.from({ length: 12 }, (_, pc) => getPianoKeyMusicInfo(60 + pc, key))
          expect(notes.filter((n) => n.isDiatonic)).toHaveLength(7)
          expect(notes.every((n) => n.solfege.length > 0 && n.spelling.pitchClass === n.pitchClass)).toBe(true)
        }
      }
    }
  })
})

describe('octave notation (reference Do = G4)', () => {
  const cases: [string, string, number][] = [
    ['G3', 'Do', -1],
    ['G4', 'Do', 0],
    ['G5', 'Do', 1],
    ['A3', 'Re', -1],
    ['B4', 'Mi', 0],
    ['B5', 'Mi', 1],
    ['F#4', 'Si', -1],
    ['G2', 'Do', -2],
    ['A6', 'Re', 2],
  ]

  it.each(cases)('%s is %s at octave position %i', (note, solfege, position) => {
    expect(info(note, G_MAJOR)).toMatchObject({ solfege, octavePosition: position })
  })

  it('uses the brief formula', () => {
    expect(getOctavePosition(55, 67)).toBe(-1)
    expect(getOctavePosition(67, 67)).toBe(0)
    expect(getOctavePosition(78, 67)).toBe(0)
    expect(getOctavePosition(79, 67)).toBe(1)
  })

  it('changing the reference Do changes octave position only', () => {
    const g4 = info('B4', G_MAJOR)
    const g3 = info('B4', { ...G_MAJOR, referenceDoMidi: noteNameToMidi('G3') })
    expect(g4.octavePosition).toBe(0)
    expect(g3.octavePosition).toBe(1)
    expect(g3.solfege).toBe(g4.solfege)
    expect(g3.isDiatonic).toBe(g4.isDiatonic)
    expect(g3.pitchClass).toBe(g4.pitchClass)
  })

  it('snaps the reference Do to the current Do pitch class in the same octave', () => {
    expect(snapReferenceDo(67, 9)).toBe(69) // G4 → A4
    expect(snapReferenceDo(67, 0)).toBe(60) // G4 → C4
    // La-based A minor: Do = C, reference octave 4 → C4.
    expect(keyOf({ tonic: 'A', scaleType: 'natural-minor', referenceDoMidi: 69 }).referenceDoMidi).toBe(60)
  })

  it('offers one reference Do per octave', () => {
    const options = getReferenceDoOptions(keyOf(G_MAJOR))
    expect(options.map((o) => o.label)).toEqual(['G2', 'G3', 'G4', 'G5', 'G6'])
  })
})
