# Music Engine Design (Phase 2)

## Design Goals

The Music Theory Engine (`src/engines/music/`) is a pure-TypeScript, stateless calculation layer completely decoupled from React, Zustand, Tone.js, and DOM/keyboard input. Given a MIDI pitch and a `MusicKeyConfig`, it computes note spelling, scale membership, movable-Do solfege, numeric notation, chromatic alteration, frequency, and relative octave position.

## Module Overview

| Module | Responsibility |
| --- | --- |
| `midi.ts` | Canonical MIDI note helpers (`0–127`, `getPitchClass`, `getOctave`, `midiToNoteName`, `noteNameToMidi`, `isBlackKey`, `octaveStartMidi`, `pitchClassToMidi`). |
| `frequency.ts` | Equal-temperament pitch conversion (`midiToFrequency`, `frequencyToMidi`, A4 = 440 Hz). |
| `interval.ts` | Pitch-class arithmetic (`normalizePitchClass`, `pitchClassInterval`, `signedPitchClassDistance`, `transposePitchClass`, `getIntervalName`). |
| `spelling.ts` | Letter + accidental representation (`SpelledNote`), context-free spelling, and scientific octave calculation for enharmonic edge cases (`B#3 = 60`, `Cb4 = 59`). |
| `note.ts` | Context-free `MusicalNote` factory from MIDI (`createMusicalNote`). |
| `scale.ts` | Major (`[0,2,4,5,7,9,11]`) and Natural Minor (`[0,2,3,5,7,8,10]`) scale generation with one-letter-per-degree theoretical spelling (`buildSpelledScale`, `spellTonic`, `getScale`). |
| `octave.ts` | Relative octave calculation (`Math.floor((midi - referenceDoMidi) / 12)`) and reference-Do pitch-class snapping (`snapReferenceDo`). |
| `solfege.ts` | Movable-Do solfege for major (`Do Re Mi Fa Sol La Si`), La-based minor (`La Ti Do Re Mi Fa Sol`), Do-based minor (`Do Re Me Fa Sol Le Te`), and chromatic syllables (`Di Ra Ri Me Fi Se Si Le Li Te`). |
| `key.ts` | Key resolution (`resolveKey`) and full per-key calculation (`getPianoKeyMusicInfo`), plus tonic and reference-Do option generators for UI controls. |
| `index.ts` | Barrel export of the public Music Theory Engine API. |

## Core Data Flow

```text
MusicKeyConfig (from useMusicStore)
       │
       ▼
  resolveKey(config)  ──►  ResolvedKey (tonic, 7-note scale, 12 pitch-class spellings,
       │                                doNote, snapped referenceDoMidi, convention)
       ▼
  getPianoKeyMusicInfo(midi, resolvedKey)
       │
       ▼
  PianoKeyMusicInfo  ──►  PianoKey & SolfegeLabel (pure visual rendering)
```

Meanwhile, audio playback uses `midiToAudioNote(midi)` (`src/engines/audio/audioNote.ts`), guaranteeing that changing tonic, scale, solfege convention, reference Do, or accidental preference never changes the physical pitch produced by the piano.
