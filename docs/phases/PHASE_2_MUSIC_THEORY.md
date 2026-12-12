# PHASE 2 — MUSIC THEORY ENGINE

## 1. Phase Overview

**Phase Name:** Music Theory Engine

**Project:** Virtual Piano & Vocal Practice

**Objective:**

Develop a music theory engine that understands musical notes, MIDI pitch, scales, keys, solfege, and octave relationships.

The engine must dynamically translate piano pitches into musical information based on the user's selected tonic and scale.

The primary goal is to support vocal practice and choir song learning using movable Do solfege.

## 2. Phase Goals

By the end of Phase 2, the application must:

1. Recognize all 12 chromatic pitch classes.
2. Identify notes and their octave positions.
3. Convert notes into MIDI representations.
4. Calculate musical frequencies when needed.
5. Generate major and minor scales.
6. Support 12 tonic selections.
7. Support movable Do solfege.
8. Convert musical notes into solfege.
9. Support lower, normal, and higher octave notation.
10. Display musical note names and solfege labels together.
11. Update piano labels automatically when the tonic changes.
12. Support basic chromatic note identification.
13. Provide a tested and reusable music theory engine.

## 3. Architecture Principles

The Music Theory Engine must remain independent of:

- React components.
- Audio playback implementation.
- Tone.js Sampler.
- Piano UI.
- Keyboard input handling.

The engine must accept musical data and return calculated musical information.

Example:

Input:
- MIDI: 71
- Tonic: G
- Scale: Major
- Reference Do: G4

Output:
- Note name: B4
- Solfege: Mi
- Scale degree: 3
- Numeric notation: 3
- Octave position: Normal

The result must be usable by any application component.

## 4. Music Note System

### 4.1 Chromatic Notes

Support the 12 pitch classes:

| Index | Pitch |
|---|---|
| 0 | C |
| 1 | C# / Db |
| 2 | D |
| 3 | D# / Eb |
| 4 | E |
| 5 | F |
| 6 | F# / Gb |
| 7 | G |
| 8 | G# / Ab |
| 9 | A |
| 10 | A# / Bb |
| 11 | B |

The internal representation must use integer pitch classes from 0 to 11.

### 4.2 MIDI Representation

Use MIDI note numbers as the canonical representation of individual pitches.

A MIDI number identifies both pitch class and octave.

Reference values using the common scientific pitch notation convention:

| Note | MIDI |
|---|---:|
| C4 | 60 |
| C#4 | 61 |
| D4 | 62 |
| A4 | 69 |
| B4 | 71 |
| C5 | 72 |

Important: Keep the MIDI representation independent of the naming convention used by the audio library.

### 4.3 Note Information

Create a reusable note model.

Example:

```ts
interface MusicalNote {
  midi: number;
  pitchClass: number;
  noteName: string;
  octave: number;
  frequency: number;
}
```

Note information must be generated from MIDI.

Support:
- Sharp notation.
- Flat notation.
- Octave identification.
- Frequency calculation.

The note spelling preference must not change the actual pitch.

## 5. Scale Engine

### 5.1 Major Scale

Use the interval pattern:

```ts
[0, 2, 4, 5, 7, 9, 11]
```

Example G Major:

```text
G - A - B - C - D - E - F# - G
```

Example C Major:

```text
C - D - E - F - G - A - B - C
```

### 5.2 Natural Minor Scale

Use the interval pattern:

```ts
[0, 2, 3, 5, 7, 8, 10]
```

Example A Natural Minor:

```text
A - B - C - D - E - F - G - A
```

Phase 2 supports natural minor as the initial minor scale type.

Harmonic minor and melodic minor are reserved for future development.

### 5.3 Scale Generation

The engine must generate scales dynamically based on:

- Tonic.
- Scale type.
- Note spelling preference.

Example:

```ts
getScale({
  tonic: "G",
  type: "major"
});
```

Expected result:

```ts
[
  "G",
  "A",
  "B",
  "C",
  "D",
  "E",
  "F#"
]
```

Use proper theoretical note spelling where practical.

For example, a D-flat major scale should prefer Db, Eb, F, Gb, Ab, Bb, C rather than arbitrarily displaying every pitch using sharps.

## 6. Key and Tonic System

### 6.1 Supported Tonics

Support all 12 chromatic tonic pitch classes.

```ts
type Tonic =
  | "C"
  | "C#"
  | "D"
  | "D#"
  | "E"
  | "F"
  | "F#"
  | "G"
  | "G#"
  | "A"
  | "A#"
  | "B";
```

Flat equivalents should also be supported through note spelling configuration.

### 6.2 Key Configuration

Create a configuration model:

```ts
interface MusicKeyConfig {
  tonic: Tonic;
  scaleType: "major" | "natural-minor";
  referenceDoMidi: number;
  accidentalPreference: "sharp" | "flat" | "auto";
}
```

### 6.3 Reference Do

The reference Do defines the octave in which the tonic is treated as the normal Do.

Example:

- Key: G Major.
- Reference Do: G4.
- G3: lower Do.
- G4: normal Do.
- G5: higher Do.

Reference Do is a configurable musical reference, not a fixed property of the key.

Changing the reference Do must update octave notation without changing pitch class or scale membership.

## 7. Solfege Engine

### 7.1 Movable Do

The application must use movable Do as its primary solfege system.

For major scales:

| Degree | Solfege | Numeric Notation |
|---|---|---:|
| 1 | Do | 1 |
| 2 | Re | 2 |
| 3 | Mi | 3 |
| 4 | Fa | 4 |
| 5 | Sol | 5 |
| 6 | La | 6 |
| 7 | Si | 7 |

Example G Major:

| Note | Solfege |
|---|---|
| G | Do |
| A | Re |
| B | Mi |
| C | Fa |
| D | Sol |
| E | La |
| F# | Si |

### 7.2 Minor Solfege

Support two minor solfege conventions.

**La-based minor:**

For A Natural Minor:

| Note | Solfege |
|---|---|
| A | La |
| B | Ti |
| C | Do |
| D | Re |
| E | Mi |
| F | Fa |
| G | Sol |

**Do-based minor:**

For A Natural Minor:

| Note | Solfege |
|---|---|
| A | Do |
| B | Re |
| C | Me |
| D | Fa |
| E | Sol |
| F | Le |
| G | Te |

The selected convention must be configurable.

Do not treat the two conventions as interchangeable.

### 7.3 Chromatic Solfege

Notes outside the selected diatonic scale must be identified as chromatic.

Use a configurable chromatic solfege convention.

Initial supported major-scale syllables:

| Scale Degree | Chromatic Syllable |
|---|---|
| Raised Do | Di |
| Lowered Re | Ra |
| Raised Re | Ri |
| Lowered Mi | Me |
| Raised Fa | Fi |
| Lowered Sol | Se |
| Raised Sol | Si |
| Lowered La | Le |
| Raised La | Li |
| Lowered Do | Te |
| Lowered Ti | Ta |

The engine must distinguish:
- Diatonic notes.
- Raised scale degrees.
- Lowered scale degrees.

Enharmonic notes may have different spellings and solfege names depending on musical context.

For this phase, use scale spelling and accidental preference to choose a consistent representation. Advanced contextual chromatic analysis is reserved for a future phase.

## 8. Octave Notation

The application must distinguish lower, normal, and higher octave positions.

Use the following conceptual notation:

| Position | Display |
|---|---|
| Lower octave | Dot below |
| Normal octave | No dot |
| Higher octave | Dot above |

Examples:

- Lower Do: dot below 1.
- Normal Do: 1.
- Higher Do: dot above 1.

The same rules apply to Re, Mi, Fa, Sol, La, and Si.

### Octave Calculation

Use MIDI values to determine octave relationships.

The reference Do MIDI determines the normal octave.

Conceptually:

```ts
octavePosition =
  Math.floor((midi - referenceDoMidi) / 12);
```

Interpretation:

- Negative result: lower octave.
- Zero: normal octave.
- Positive result: higher octave.

The UI should support multiple octave distances, not just one lower and one higher octave.

For example:
- Two octaves below.
- One octave below.
- Normal octave.
- One octave above.
- Two octaves above.

### Display Rules

Use a reusable notation component.

Do not manually insert Unicode combining dots throughout the Music Engine.

Store octave information structurally and let the UI render the appropriate notation.

## 9. Piano Integration

The existing Phase 1 piano implementation must remain functional.

Each piano key should receive its musical information from the Music Theory Engine.

Example key data:

```ts
interface PianoKeyMusicInfo {
  midi: number;
  noteName: string;
  solfege: string;
  degree: number;
  octavePosition: number;
  isDiatonic: boolean;
  numericNotation: number;
}
```

The piano UI must display:

- Musical note name.
- Solfege name.

Default display:

```text
G
Do
```

The labels must update immediately when the user changes:
- Tonic.
- Scale type.
- Minor solfege convention.
- Reference Do.
- Accidental preference.

The audio engine must continue playing the same MIDI pitch for the same physical piano key.

Changing the tonic must not change the physical pitch of existing piano keys.

Only their musical interpretation and labels change.

## 10. Music Configuration UI

Create a basic configuration interface.

Components:

```text
components/
  music/
    MusicSettings.tsx
    KeySelector.tsx
    ScaleSelector.tsx
    SolfegeSelector.tsx
    ReferenceDoSelector.tsx
    AccidentalSelector.tsx
    SolfegeLabel.tsx
```

Required controls:

1. Tonic selector.
2. Major / Natural Minor selector.
3. Solfege convention selector.
4. Reference Do selector.
5. Sharp / Flat / Automatic spelling selector.

The controls must be connected to shared music settings state.

Avoid embedding music calculations inside the components.

## 11. State Management

Use Zustand.

Suggested store:

```ts
interface MusicSettingsState {
  tonic: Tonic;
  scaleType: "major" | "natural-minor";
  solfegeConvention: "major" | "la-based" | "do-based";
  referenceDoMidi: number;
  accidentalPreference: "sharp" | "flat" | "auto";

  setTonic: (tonic: Tonic) => void;
  setScaleType: (
    type: "major" | "natural-minor"
  ) => void;
  setReferenceDo: (midi: number) => void;
}
```

The store must only contain configuration and application state.

Music calculations belong in pure functions in the Music Engine.

Persist music preferences using localStorage.

Do not persist active note states.

## 12. Suggested Folder Structure

```text
src/
  engines/
    music/
      note.ts
      midi.ts
      frequency.ts
      interval.ts
      scale.ts
      key.ts
      solfege.ts
      octave.ts
      spelling.ts
      index.ts

  components/
    music/
      MusicSettings.tsx
      KeySelector.tsx
      ScaleSelector.tsx
      SolfegeSelector.tsx
      ReferenceDoSelector.tsx
      AccidentalSelector.tsx
      SolfegeLabel.tsx

  stores/
    useMusicStore.ts

  types/
    music.ts

  utils/
    musicFormatting.ts
```

Adapt this structure to the actual Phase 1 project. Do not duplicate existing modules or move working code unnecessarily.

## 13. Testing Requirements

Use Vitest.

### Note and MIDI Tests

- Convert MIDI to note name.
- Convert pitch class correctly.
- Identify octave.
- Calculate frequency.
- Handle sharp and flat notation.

### Scale Tests

- Generate C Major.
- Generate G Major.
- Generate D Major.
- Generate A Natural Minor.
- Generate E Natural Minor.
- Verify scale interval patterns.

### Solfege Tests

- C Major maps C to Do.
- G Major maps G to Do.
- G Major maps B to Mi.
- G Major maps F# to Si.
- A Natural Minor supports La-based solfege.
- A Natural Minor supports Do-based solfege.
- Chromatic notes are identified correctly.

### Octave Tests

Using G4 as reference Do:

- G3 is lower Do.
- G4 is normal Do.
- G5 is higher Do.
- A3 is lower Re.
- B4 is normal Mi.
- B5 is higher Mi.

### Integration Tests

- Changing tonic updates piano labels.
- Changing scale updates solfege interpretation.
- Changing reference Do updates octave notation.
- Changing accidental preference updates note spelling.
- Audio playback remains unchanged when only music configuration changes.

## 14. Out of Scope

Do not implement these features in Phase 2:

- Chord generation and progression.
- SATB arrangement.
- Song notation editor.
- Song playback engine.
- Automatic vocal pitch detection.
- Microphone input.
- Real-time pitch correction.
- Metronome.
- Advanced music score rendering.
- Cloud synchronization.
- Backend API.

These features belong to future development phases.

## 15. Phase 2 Acceptance Criteria

- [x] 12 chromatic pitch classes supported.
- [x] MIDI conversion works.
- [x] Octave identification works.
- [x] Frequency calculation works.
- [x] Major scale generation works.
- [x] Natural minor scale generation works.
- [x] 12 tonic selections work.
- [x] Movable Do works.
- [x] La-based minor works.
- [x] Do-based minor works.
- [x] Chromatic note identification works.
- [x] Lower, normal, and higher octave notation works.
- [x] Reference Do is configurable.
- [x] Sharp and flat spelling works.
- [x] Piano labels update dynamically.
- [x] Audio playback remains independent of music configuration.
- [x] Music settings persist locally.
- [x] Important unit and integration tests pass.
- [x] Existing Phase 1 functionality remains intact.

## 16. Deliverables

At the end of Phase 2:

1. Complete Music Theory Engine.
2. MIDI and note conversion utilities.
3. Major and natural minor scale generators.
4. Key and tonic configuration.
5. Movable Do implementation.
6. Minor solfege conventions.
7. Octave notation system.
8. Dynamic piano note labels.
9. Music settings interface.
10. Zustand music settings store.
11. Unit and integration tests.
12. Updated project documentation.

## 17. Completion Report

Before declaring Phase 2 complete, provide:

- Implemented features.
- Updated folder structure.
- Music theory implementation decisions.
- Supported solfege conventions.
- Supported scale types.
- Test results.
- Known limitations.
- Remaining tasks.
- Confirmation that all acceptance criteria have been checked.

Only proceed to Phase 3 after Phase 2 has been reviewed and approved.