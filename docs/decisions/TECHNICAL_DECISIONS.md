# Technical Decisions

## TD-001: Local Salamander Grand Piano Samples (30 MP3 files, A0–C8)
- **Decision:** Bundle 30 MP3 samples (every minor third from `A0` to `C8`) from the Salamander Grand Piano (CC BY 3.0) under `public/audio/piano/`.
- **Rationale:** Satisfies the local-first requirement (zero runtime external URL dependencies), keeps total asset size small (~2.0 MB), and gives `Tone.Sampler` accurate pitch interpolation across the full 88-key piano range without noticeable artifacts.

## TD-002: Driver Abstraction Around Tone.js Sampler
- **Decision:** Separate `AudioEngine` state/polyphony logic from `Tone.Sampler` via the `SamplerDriver` interface (`audioTypes.ts`) and lazy-import `tone` inside `PianoSampler.ts`.
- **Rationale:** Keeps audio logic independent of React, prevents touching `AudioContext` before user interaction, code-splits Tone.js (~340 kB) into its own chunk, and allows fast deterministic unit tests in jsdom via `FakeSamplerDriver`.

## TD-003: Multi-Source Input Tracking via `ActiveNoteTracker`
- **Decision:** Tag every note press with an `InputSourceId` (`keyboard:<code>` or `pointer:<pointerId>`).
- **Rationale:** Allows simultaneous multi-touch chords, mouse + keyboard overlap on the same key, and safe release of individual pointers without duplicate audio triggers or stuck notes.

## TD-004: Unified Pointer Events & Glissando Support
- **Decision:** Use Pointer Events on `PianoKey` with `touch-none`, releasing implicit touch pointer capture on `pointerdown`, and attaching window-level `pointerup`/`pointercancel` listeners.
- **Rationale:** Unifies mouse, touch, and pen input, supports sliding across keys (glissando), and guarantees notes release even if a finger or cursor leaves the keyboard area.

## TD-005: Per-Key Store Subscription for Render Performance
- **Decision:** Wrap `PianoKey` in `React.memo` and subscribe each key only to `state.activeNotes.has(midi)`.
- **Rationale:** Pressing or releasing a note re-renders only that specific key instead of all 37+ keys on the keyboard.

## TD-006: `KeyboardEvent.code` Mapping
- **Decision:** Map physical key codes (`KeyA`..`KeyK`, `KeyW`, `KeyE`, `KeyT`, `KeyY`, `KeyU`) rather than `event.key`.
- **Rationale:** Remains consistent regardless of Shift/Caps Lock or OS keyboard layout while ignoring modifier shortcuts (`Ctrl`/`Meta`/`Alt`) and editable input fields.

## TD-007: Key-Aware Theoretical Note Spelling (`auto` / `sharp` / `flat`)
- **Decision:** Spell every diatonic scale with one unique letter per degree (`A–G`) and choose enharmonic tonic spellings in `auto` mode by minimizing accidentals (e.g., `Db` Major over `C#` Major; `C#` Minor over `Db` Minor). Chromatic notes follow the key signature direction in `auto` mode (with `Bb`/`Te` in C Major) or the user's explicit `#`/`b` preference while avoiding double accidentals when a simpler spelling exists.
- **Rationale:** Matches standard music theory and choir/vocal sheet music conventions rather than blindly showing sharps for every accidental.

## TD-008: Explicit Separation of Major, La-based Minor, and Do-based Minor Solfege
- **Decision:** Major keys always use movable Do on the tonic (`Do Re Mi Fa Sol La Si`). Natural minor keys expose a dedicated `minorSolfegeConvention` setting (`la-based`: `La Ti Do Re Mi Fa Sol` with `Do` on the relative major tonic; `do-based`: `Do Re Me Fa Sol Le Te` with `Do` on the minor tonic).
- **Rationale:** Prevents treating the two minor solfege systems as interchangeable and preserves the distinction between natural 7th (`Si` in major, `Ti` in minor) and raised 5th (`Si` in minor).

## TD-009: Structural Octave Notation (`SolfegeLabel`) & Reference Do Snapping
- **Decision:** Store octave distance as an integer (`Math.floor((midi - referenceDoMidi) / 12)`) and render dots above/below structurally in `SolfegeLabel.tsx` instead of Unicode combining marks. When tonic or minor convention changes, `snapReferenceDo` keeps the same scientific octave on the new `Do` pitch class.
- **Rationale:** Ensures crisp cross-platform rendering for multiple octave distances (`±1`, `±2`, `±3`) and avoids jarring octave jumps when switching keys.

## TD-010: Audio-Independent Pitch Translation (`midiToAudioNote`)
- **Decision:** Keep `PianoController` calling `midiToAudioNote(midi)` (always sharp-spelled for Tone.js) instead of the Music Engine's key-aware spelling.
- **Rationale:** Guarantees that changing tonic, scale, or spelling preference updates only visual labels and never alters the physical audio pitch.
