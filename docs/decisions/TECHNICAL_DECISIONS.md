# Technical Decisions

## TD-001: Local Salamander Grand Piano Samples (30 MP3 files, A0–C8)
- **Decision:** Bundle 30 MP3 samples (every minor third from `A0` to `C8`) from the Salamander Grand Piano (CC BY 3.0) under `public/audio/piano/`.
- **Rationale:** Satisfies the local-first requirement (zero runtime external URL dependencies), keeps total asset size small (~2.0 MB), and gives `Tone.Sampler` accurate pitch interpolation across the full 88-key piano range without noticeable artifacts.

## TD-002: Driver Abstraction Around Tone.js Sampler
- **Decision:** Separate `AudioEngine` state/polyphony logic from `Tone.Sampler` via the `SamplerDriver` interface (`audioTypes.ts`) and lazy-import `tone` inside `PianoSampler.ts`.
- **Rationale:** Keeps audio logic independent of React, prevents touching `AudioContext` before user interaction, code-splits Tone.js (~340 kB) into its own chunk, and allows fast deterministic unit tests in jsdom via `FakeSamplerDriver`.

## TD-003: Multi-Source Input Tracking via `ActiveNoteTracker`
- **Decision:** Tag every note press with an `InputSourceId` (`keyboard:<code >` or `pointer:<pointerId>`).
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
