# Virtual Piano & Vocal Practice

Local-first virtual piano web application for vocal practice, pitch recognition, scale study, and choir rehearsal.

> **Current Status:** Phase 4 — Advanced Vocal Practice (in progress; Milestone 4.10 — Piano Recording & Vocal Accompaniment is pending implementation).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Audio Engine:** Tone.js (`Tone.Sampler`) on Web Audio API with locally bundled acoustic piano samples
- **State Management:** Zustand
- **Icons:** Lucide React
- **Testing:** Vitest, Testing Library, Playwright

## Getting Started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the codebase |
| `npm test` | Run unit & component tests with Vitest |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run test:e2e` | Run Playwright E2E tests (desktop & mobile Chromium) |
| `npm run samples:download` | Re-download local Salamander Grand Piano samples into `public/audio/piano/` |

## Default Keyboard Mapping (Phase 1)

| Computer Key | Note |
| --- | --- |
| `A` `S` `D` `F` `G` `H` `J` `K` | C4, D4, E4, F4, G4, A4, B4, C5 |
| `W` `E` `T` `Y` `U` | C#4, D#4, F#4, G#4, A#4 |

## Audio Sample Attribution

Piano samples in `public/audio/piano/` are from the **Salamander Grand Piano** by Alexander Holm, licensed under **CC BY 3.0** (see [`public/audio/piano/LICENSE.txt`](public/audio/piano/LICENSE.txt)).

## Project Documentation

- [`docs/MASTER_PROJECT_BRIEF.md`](docs/MASTER_PROJECT_BRIEF.md)
- [`docs/phases/PHASE_1_CORE_PIANO_ENGINE.md`](docs/phases/PHASE_1_CORE_PIANO_ENGINE.md)
- [`docs/phases/PHASE_2_MUSIC_THEORY.md`](docs/phases/PHASE_2_MUSIC_THEORY.md)
- [`docs/phases/PHASE_3_CUSTOMIZATION.md`](docs/phases/PHASE_3_CUSTOMIZATION.md)
- [`docs/phases/PHASE_4_VOCAL_PRACTICE.md`](docs/phases/PHASE_4_VOCAL_PRACTICE.md) — includes pending Milestone 4.10 (MIDI piano recording and vocal accompaniment)
- [`docs/architecture/SYSTEM_ARCHITECTURE.md`](docs/architecture/SYSTEM_ARCHITECTURE.md)
- [`docs/architecture/MUSIC_ENGINE_DESIGN.md`](docs/architecture/MUSIC_ENGINE_DESIGN.md)
- [`docs/decisions/TECHNICAL_DECISIONS.md`](docs/decisions/TECHNICAL_DECISIONS.md)