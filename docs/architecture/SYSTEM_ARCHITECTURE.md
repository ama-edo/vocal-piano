# System Architecture (Phase 1 — Core Piano Engine)

## Overview

The application separates audio playback, input handling, state management, and UI rendering into distinct modules so future phases (Music Theory Engine in Phase 2, Customization & Persistence in Phase 3) can plug in without rewriting the piano UI or audio layer.

## Module Boundaries

### 1. Audio Engine (`src/engines/audio/`)
- `AudioEngine.ts`: Framework-independent controller managing lazy initialization, loading state (`idle` | `loading` | `ready` | `error`), polyphonic note triggering/release, duplicate-trigger prevention, volume in decibels, and cleanup.
- `PianoSampler.ts`: Tone.js `Tone.Sampler` driver loading 30 local Salamander Grand Piano MP3 samples from `public/audio/piano/`. Tone.js is dynamically imported to keep it code-split and avoid touching Web Audio before a user gesture.
- `audioTypes.ts`: Interfaces (`SamplerDriver`, `PianoAudioEngine`, `AudioEngineDependencies`) enabling unit tests to run against a `FakeSamplerDriver`.

### 2. Keyboard & Input Coordination (`src/engines/keyboard/`, `src/engines/piano/`)
- `KeyboardEngine.ts`: Listens to `keydown`, `keyup`, `blur`, and `visibilitychange` on `window`. Uses `KeyboardEvent.code` for layout independence, ignores auto-repeat and editable fields, and releases all held notes on focus loss.
- `keyboardMapping.ts`: Default C4–C5 physical key mapping and inverse MIDI-to-key-hint map.
- `ActiveNoteTracker.ts`: Reference-counts active notes per `InputSourceId` (e.g. `keyboard:KeyA`, `pointer:1`) so overlapping mouse, touch, and keyboard inputs on the same pitch never double-trigger or prematurely cut off a note.
- `PianoController.ts`: Single entry point for all note-on/note-off events. Coordinates `ActiveNoteTracker`, drives `AudioEngine`, and notifies visual state subscribers.

### 3. Runtime Singletons (`src/runtime/pianoRuntime.ts`)
- Instantiates `audioEngine` and `pianoController` once at module load so React re-renders never recreate the `Tone.Sampler`. Disposes cleanly on Vite HMR.

### 4. State Management (`src/stores/`)
- `usePianoStore.ts`: Visible octave range (`startOctave`, `octaveCount`), visual `activeNotes` set, `volume`, and mirrored `audioStatus`/`audioError`. Contains no audio scheduling logic.
- `useSettingsStore.ts`: Basic display toggles (`showNoteLabels`, `showKeyboardHints`).

### 5. Hooks & UI (`src/hooks/`, `src/components/`)
- `useAudioEngine.ts`: Mirrors engine state into `usePianoStore`, pushes volume updates to `audioEngine`, and preloads Tone.js.
- `usePianoInput.ts`: Attaches `KeyboardEngine` and provides unified Pointer Events handlers (`onPointerDown`, `onPointerUp`, `onPointerLeave`, `onPointerCancel`, `onPointerEnter` for glissando) plus a global `pointerup`/`pointercancel` safety net.
- `PianoKeyboard.tsx` & `PianoKey.tsx`: `PianoKey` is memoized and subscribes only to its own `activeNotes.has(midi)` boolean, preventing unrelated keys from re-rendering during playback.
- `PianoControls.tsx`, `PianoStatus.tsx`, `AppHeader.tsx`, `AppLayout.tsx`: Responsive layout with volume control, octave range selector, audio status/retry button, and display settings popover.

### 6. MIDI & Layout Utilities (`src/utils/`)
- `midi.ts`: Minimal MIDI pitch conversion helpers (`midiToNoteName`, `noteNameToMidi`, `isBlackKey`, `midiToFrequency`, `octaveStartMidi`) using MIDI numbers as the primary pitch representation.
- `pianoLayout.ts`: Builds ordered key metadata (`PianoKeyData`) and clamps octave ranges within C1–C8.
