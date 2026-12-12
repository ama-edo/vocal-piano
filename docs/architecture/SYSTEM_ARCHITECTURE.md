# System Architecture (Phases 1–3.1)

## Overview

The application separates audio playback, input handling, state management, and UI rendering into distinct modules so future phases (Music Theory Engine in Phase 2, Customization & Persistence in Phase 3) can plug in without rewriting the piano UI or audio layer.

## Module Boundaries

### 1. Audio Engine (`src/engines/audio/`)
- `AudioEngine.ts`: Framework-independent controller managing lazy initialization, loading state (`idle` | `loading` | `ready` | `error`), polyphonic note triggering/release, duplicate-trigger prevention, volume in decibels, and cleanup.
- `PianoSampler.ts`: Tone.js `Tone.Sampler` driver loading 30 local Salamander Grand Piano MP3 samples from `public/audio/piano/`. Tone.js is dynamically imported to keep it code-split and avoid touching Web Audio before a user gesture.
- `audioNote.ts`: Maps MIDI directly to Tone.js sharp names (`C#4`), keeping audio playback independent of key-aware spelling.
- `audioTypes.ts`: Interfaces (`SamplerDriver`, `PianoAudioEngine`, `AudioEngineDependencies`) enabling unit tests to run against a `FakeSamplerDriver`.

### 1b. Music Theory Engine (`src/engines/music/`)
- Pure-TypeScript modules (`midi.ts`, `frequency.ts`, `interval.ts`, `spelling.ts`, `note.ts`, `scale.ts`, `octave.ts`, `solfege.ts`, `key.ts`) independent of React and Tone.js. See `MUSIC_ENGINE_DESIGN.md` for details.

### 2. Keyboard & Input Coordination (`src/engines/keyboard/`, `src/engines/piano/`)
- `KeyboardEngine.ts`: Listens to `keydown`, `keyup`, `blur`, and `visibilitychange` on `window`. Uses `KeyboardEvent.code` for layout independence, ignores auto-repeat and editable fields, and releases all held notes on focus loss.
- `keyboardMapping.ts`: Default C4–C5 physical key mapping and inverse MIDI-to-key-hint map.
- `ActiveNoteTracker.ts`: Reference-counts active notes per `InputSourceId` (e.g. `keyboard:KeyA`, `pointer:1`) so overlapping mouse, touch, and keyboard inputs on the same pitch never double-trigger or prematurely cut off a note.
- `PianoController.ts`: Single entry point for all note-on/note-off events. Coordinates `ActiveNoteTracker`, drives `AudioEngine`, and notifies visual state subscribers.

### 3. Runtime Singletons (`src/runtime/pianoRuntime.ts`)
- Instantiates `audioEngine` and `pianoController` once at module load so React re-renders never recreate the `Tone.Sampler`. Disposes cleanly on Vite HMR.

### 4. Storage & Validation Layer (`src/services/`)
- `settingsStorage.ts`: Versioned `localStorage` envelope (`readVersionedStorage`, `writeVersionedStorage`, `removeStorageKey`) with migration hooks, plus sanitizers and validators for `MusicKeyConfig`, `PianoRangeConfig`, `DisplayConfig`, and `KeyboardConfig` (including duplicate-assignment detection and supported key-code filtering).
- `practicePresetStorage.ts`: Versioned persistence and sanitization for `PracticePreset[]`.

### 5. State Management (`src/stores/`)
- `usePianoStore.ts`: Visible octave range (`startOctave`, `octaveCount`), visual `activeNotes` set, `volume`, and mirrored `audioStatus`/`audioError`. Contains no audio scheduling logic and is not persisted.
- `useMusicStore.ts`: Music configuration (`tonic`, `scaleType`, `minorSolfegeConvention`, `referenceDoMidi`, `accidentalPreference`), persisted to `localStorage` (`vocal-piano:music-settings`) using `sanitizeMusicKeyConfig`.
- `useKeyboardStore.ts`: Physical keyboard mapping state with validation, duplicate replacement reporting, unassign, and reset actions.
- `useSettingsStore.ts`: Display customization (`labelDisplayMode`: `'both' | 'note' | 'solfege' | 'none'`, `showKeyboardHints`) kept in sync with `showNoteLabels` / `showSolfegeLabels`.
- `usePracticePresetStore.ts`: CRUD state for `PracticePreset[]` (`createPreset`, `updatePreset`, `deletePreset`, `setPresets`).

### 5. Hooks & UI (`src/hooks/`, `src/components/`)
- `useAudioEngine.ts`: Mirrors engine state into `usePianoStore`, pushes volume updates to `audioEngine`, and preloads Tone.js.
- `useResolvedKey.ts`: Memoizes `resolveKey(...)` from `useMusicStore` settings.
- `usePianoInput.ts`: Attaches `KeyboardEngine` and provides unified Pointer Events handlers (`onPointerDown`, `onPointerUp`, `onPointerLeave`, `onPointerCancel`, `onPointerEnter` for glissando) plus a global `pointerup`/`pointercancel` safety net.
- `components/music/`: `MusicSettings.tsx`, `KeySelector.tsx`, `ScaleSelector.tsx`, `SolfegeSelector.tsx`, `ReferenceDoSelector.tsx`, `AccidentalSelector.tsx`, and `SolfegeLabel.tsx` (structural octave dot notation).
- `PianoKeyboard.tsx` & `PianoKey.tsx`: `PianoKey` is memoized, receives precomputed `PianoKeyMusicInfo`, and subscribes only to its own `activeNotes.has(midi)` boolean.
- `PianoControls.tsx`, `PianoStatus.tsx`, `AppHeader.tsx`, `AppLayout.tsx`: Responsive layout with volume control, octave range selector, audio status/retry button, and display settings popover.

### 6. Layout & Formatting Utilities (`src/utils/`)
- `pianoLayout.ts`: Builds ordered key metadata (`PianoKeyData`) and clamps octave ranges within C1–C8.
- `musicFormatting.ts`: Display/accessibility helpers (`formatKeyName`, `formatScale`, `describeOctavePosition`, `describeMusicInfo`).
