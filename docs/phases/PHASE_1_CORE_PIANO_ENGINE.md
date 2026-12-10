# PHASE 1 — CORE PIANO ENGINE

## 1. Phase Overview

**Phase Name:** Core Piano Engine

**Objective:**

Build a functional virtual piano that can produce sampled piano sounds through mouse, touch, and physical computer keyboard input.

This phase establishes the foundation for all future music and vocal practice features.

The focus is audio playback, keyboard interaction, and piano UI.

Advanced music theory features are outside the scope of this phase.

## 2. Phase Goals

By the end of Phase 1, the application must:

1. Run locally using Vite.
2. Display an interactive virtual piano.
3. Produce realistic piano sounds using audio samples.
4. Play notes when a piano key is pressed.
5. Stop notes when a piano key is released.
6. Support mouse and touch interactions.
7. Support physical computer keyboard input.
8. Support multiple simultaneous notes.
9. Provide basic piano controls.
10. Work in desktop and mobile browsers.

## 3. Technology Requirements

- React.
- TypeScript.
- Vite.
- Tone.js.
- Tone.Sampler.
- Tailwind CSS.
- Zustand.
- Lucide React.
- Vitest.

Do not introduce a backend.

## 4. Initial Project Setup

Initialize the project using Vite React TypeScript template.

Recommended commands:

```bash
npm create vite@latest vocal-piano -- --template react-ts

cd vocal-piano

npm install

npm install tone zustand lucide-react

npm install -D tailwindcss @tailwindcss/vite vitest
```

Configure Tailwind CSS using the current Vite integration.

Start development server:

```bash
npm run dev
```

The application must be accessible through the local development server.

## 5. Piano Audio Engine

### 5.1 Audio Implementation

Use Tone.js Sampler.

The application must load piano samples from local project assets.

Example asset structure:

```text
public/
  audio/
    piano/
      C4.mp3
      E4.mp3
      G4.mp3
      C5.mp3
```

This is an example structure, not a requirement to use only four samples.

Choose a properly licensed piano sample set with sufficient note coverage and document its license and attribution.

Tone.js Sampler can interpolate between sampled notes, allowing the application to play pitches that do not have individual sample files.

### 5.2 Audio Engine Responsibilities

Create a dedicated audio module.

Responsibilities:

- Initialize audio context.
- Load piano samples.
- Track loading status.
- Play notes.
- Release notes.
- Control volume.
- Prevent duplicate note triggering.
- Handle audio errors.

Suggested interface:

```ts
interface AudioEngine {
  initialize(): Promise<void>;

  playNote(
    note: string,
    velocity?: number
  ): void;

  releaseNote(note: string): void;

  setVolume(volume: number): void;

  dispose(): void;
}
```

Implementation details can be adjusted to match Tone.js API requirements.

### 5.3 Audio Interaction Rules

- Audio must initialize after user interaction.
- Show a loading indicator while samples load.
- Prevent note playback before the sampler is ready.
- Do not recreate the sampler on every React render.
- Ensure release is called when input ends.
- Support overlapping notes.
- Clean up active notes and audio resources appropriately.

## 6. Virtual Piano UI

Create reusable components.

Suggested components:

```text
components/
  piano/
    PianoKeyboard.tsx
    PianoKey.tsx
    PianoControls.tsx
    PianoStatus.tsx
```

### 6.1 Piano Keyboard

Requirements:

- Display white and black keys.
- Arrange keys in correct musical order.
- Highlight keys while pressed.
- Support configurable visible note range.
- Keep key dimensions responsive.
- Make the keyboard usable on touch screens.

Initial range recommendation:

C3 to C6.

The initial keyboard range can be adjusted during development.

### 6.2 Piano Key

Each key must support:

- Pointer down.
- Pointer up.
- Pointer leave / cancellation.
- Pressed visual state.
- Correct audio note triggering.
- Note release.

Use pointer events where possible to unify mouse and touch interactions.

Avoid duplicate note triggering when a key is held.

### 6.3 Piano Controls

Initial controls:

- Volume slider.
- Octave range selection.
- Audio initialization status.
- Sound loading status.

Advanced configuration controls are deferred to later phases.

## 7. Physical Computer Keyboard Input

The application must support playing piano notes through the physical keyboard.

Initial mapping:

| Computer Key | Piano Note |
| ------------ | ---------- |
| A            | C4         |
| W            | C#4        |
| S            | D4         |
| E            | D#4        |
| D            | E4         |
| F            | F4         |
| T            | F#4        |
| G            | G4         |
| Y            | G#4        |
| H            | A4         |
| U            | A#4        |
| J            | B4         |
| K            | C5         |

This mapping is a temporary default and will become customizable in Phase 3.

Requirements:

- Use keydown to trigger notes.
- Use keyup to release notes.
- Prevent repeated keydown events from triggering duplicate notes.
- Support simultaneous physical keys.
- Ignore input when the user is typing in an input field.
- Handle window blur to release active notes and prevent stuck notes.
- Clean up event listeners correctly.

## 8. State Management

Use Zustand for shared application state.

Suggested initial stores:

### usePianoStore

Responsible for:

- Visible piano range.
- Active piano keys.
- Volume.
- Audio status.

### useSettingsStore

Responsible for:

- Initial preferences.
- Basic piano settings.

Avoid putting high-frequency audio scheduling logic inside Zustand.

The audio engine should remain independent of React rendering.

## 9. Suggested Folder Structure

```text
src/
  components/
    piano/
      PianoKeyboard.tsx
      PianoKey.tsx
      PianoControls.tsx
      PianoStatus.tsx

    layout/
      AppHeader.tsx
      AppLayout.tsx

  engines/
    audio/
      AudioEngine.ts
      PianoSampler.ts
      audioTypes.ts

    keyboard/
      KeyboardEngine.ts
      keyboardMapping.ts

  hooks/
    useAudioEngine.ts
    usePianoInput.ts

  stores/
    usePianoStore.ts
    useSettingsStore.ts

  types/
    piano.ts
    audio.ts

  utils/
    midi.ts

  App.tsx
  main.tsx

public/
  audio/
    piano/
```

This structure is an initial recommendation. It can be refined when implementation reveals additional requirements.

## 10. Initial UI Layout

The initial screen should contain:

### Header

- Application name.
- Audio status.
- Basic settings access.

### Main Area

- Virtual piano keyboard.
- Piano note labels.
- Pressed key indicators.

### Bottom Controls

- Volume.
- Octave range.
- Audio loading status.

Design principles:

- Clean and minimal.
- Piano keyboard is the primary focus.
- Responsive layout.
- Clear pressed and released states.
- Avoid unnecessary visual elements.

Note and solfege labels will be integrated in Phase 2.

## 11. Testing Requirements

Use Vitest for unit tests.

Use Playwright for browser interaction testing.

Initial tests:

### Audio

- Audio engine initializes.
- Sampler loads successfully.
- Note playback can be triggered.
- Note release works.
- Multiple notes can play simultaneously.

### Keyboard

- Keydown triggers a note.
- Keyup releases a note.
- Repeated keydown does not duplicate playback.
- Multiple keys can be held simultaneously.
- Window blur releases active notes.

### UI

- Piano keys render correctly.
- Pressed keys show visual feedback.
- Mouse interaction works.
- Touch interaction works.
- Volume controls update the audio engine.

Some audio behavior may require browser integration tests rather than ordinary unit tests.

## 12. Out of Scope

Do not implement these features in Phase 1:

- Solfege system.
- Major and minor scale calculations.
- Key selector.
- Automatic transposition.
- Custom keyboard mapping.
- SATB practice mode.
- Song notation input.
- Metronome.
- Chord progression generator.
- User authentication.
- Backend API.
- Cloud synchronization.
- Desktop packaging.

These belong to future phases.

## 13. Phase 1 Acceptance Criteria

Phase 1 is complete when all conditions below are satisfied:

- [x] Application runs locally.
- [x] Piano keyboard renders correctly.
- [x] Piano samples load from local assets.
- [x] Audio initialization works.
- [x] Piano keys play the correct notes.
- [x] Notes release correctly.
- [x] Mouse interaction works.
- [x] Touch interaction works.
- [x] Computer keyboard interaction works.
- [x] Multiple simultaneous notes work.
- [x] Active keys have visual feedback.
- [x] Volume control works.
- [x] No stuck notes after window loses focus.
- [x] No duplicate audio playback from repeated keydown.
- [x] Responsive layout works.
- [x] Important tests pass.
- [x] Code structure follows the project architecture.

## 14. Deliverables

At the end of Phase 1:

1. Working React + TypeScript application.
2. Functional virtual piano.
3. Local piano sample integration.
4. Computer keyboard input support.
5. Mouse and touch support.
6. Audio engine implementation.
7. Basic piano controls.
8. Unit and integration tests.
9. Updated project documentation.

## 15. Completion Report

Before declaring Phase 1 complete, provide:

- Summary of implemented features.
- Project folder structure.
- Important technical decisions.
- Dependencies used.
- Test results.
- Known limitations.
- Remaining tasks.
- Confirmation that all acceptance criteria have been checked.

Only proceed to Phase 2 after Phase 1 has been reviewed and approved.