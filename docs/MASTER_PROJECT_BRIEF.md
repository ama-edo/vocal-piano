# MASTER PROJECT BRIEF
# Virtual Piano & Vocal Practice

## 1. Project Overview

**Project Name:** Virtual Piano & Vocal Practice

**Project Type:** Local-first Music Practice Application

**Primary Purpose:**

Aplikasi virtual piano untuk membantu pengguna berlatih vokal, memahami nada, mempelajari tangga nada, dan mempelajari lagu paduan suara.

Aplikasi berfungsi sebagai alat bantu latihan musik yang memungkinkan pengguna memainkan nada melalui virtual piano maupun keyboard komputer.

Aplikasi dirancang untuk penggunaan pribadi terlebih dahulu, dengan arsitektur yang memungkinkan pengembangan dan publikasi di masa mendatang.

## 2. Project Goals

Tujuan utama:

1. Menyediakan virtual piano yang dapat memainkan suara piano asli.
2. Membantu pengguna mengenali nada melalui solmisasi.
3. Membantu latihan vokal menggunakan berbagai nada dasar.
4. Mempermudah pembelajaran lagu paduan suara.
5. Menyediakan konfigurasi keyboard dan tampilan nada yang fleksibel.
6. Mendukung penggunaan lokal tanpa backend.
7. Memungkinkan aplikasi dikembangkan menjadi web application dan desktop application.

## 3. Target Platforms

Aplikasi memiliki satu codebase dengan dua target penggunaan.

### Web Application
- Berjalan melalui browser.
- Responsive untuk desktop dan mobile.
- Dapat dijalankan secara lokal melalui development server.
- Memiliki jalur pengembangan menjadi PWA.

### Desktop Application
- Target awal: Windows.
- Menggunakan codebase React yang sama.
- Tauri menjadi opsi untuk packaging desktop pada fase pengembangan berikutnya.

Tidak perlu membuat frontend terpisah untuk web dan desktop.

## 4. Technology Stack

| Category | Technology |
|---|---|
| Language | TypeScript |
| Frontend | React |
| Build Tool | Vite |
| Audio Engine | Tone.js |
| Piano Sound | Tone.Sampler |
| Audio Foundation | Web Audio API |
| Styling | Tailwind CSS |
| State Management | Zustand |
| Icons | Lucide React |
| Local Storage | localStorage |
| Advanced Storage | IndexedDB (future) |
| Unit Testing | Vitest |
| E2E Testing | Playwright |
| Desktop Packaging | Tauri (future) |

### Technology Principles

- Use TypeScript strictly.
- Prefer reusable components.
- Separate business logic from UI components.
- Keep music theory logic independent from audio logic.
- Avoid unnecessary dependencies.
- Avoid backend infrastructure during initial development.
- Keep audio assets available locally.
- Do not make runtime audio dependent on external URLs.

## 5. Core Application Features

### 5.1 Virtual Piano

The application must provide an interactive virtual piano.

Features:
- White and black piano keys.
- Play notes when keys are pressed.
- Stop notes when keys are released.
- Support simultaneous notes (polyphony).
- Support mouse and touch interactions.
- Support physical computer keyboard input.
- Configurable keyboard mapping.
- Configurable octave range.
- Configurable visible piano range.

### 5.2 Piano Sound Engine

The primary instrument is a sampled acoustic piano.

Requirements:
- Use locally available piano audio samples.
- Support realistic piano sound.
- Support simultaneous note playback.
- Handle note attack and release correctly.
- Avoid duplicate note triggering.
- Provide volume control.
- Provide audio initialization and loading states.

Tone.js Sampler is the preferred implementation.

### 5.3 Note Display

Each piano key can display:

1. Musical note name (C, D, E, F, G, A, B).
2. Solfege name (Do, Re, Mi, Fa, Sol, La, Si).

The user must be able to choose which information appears.

Default display: note name + solfege.

### 5.4 Solfege System

The application uses movable Do.

Do follows the selected tonic.

Example: Do = G, Major.

| Solfege | Note |
|---|---|
| Do | G |
| Re | A |
| Mi | B |
| Fa | C |
| Sol | D |
| La | E |
| Si | F# |
| Do | G |

The application must support octave indicators:

- Lower octave: dot below the note.
- Normal octave: no dot.
- Higher octave: dot above the note.

The notation must be represented internally using structured data rather than manually generated text.

Future requirements:
- Major solfege.
- Minor solfege.
- Chromatic notes.
- Sharp and flat representations.
- Different solfege conventions where necessary.

### 5.5 Key and Scale Configuration

The user can select:

- 12 chromatic tonic options.
- Major scale.
- Minor scale (future detailed implementation).
- Note spelling preferences (sharp / flat).
- Reference octave for Do.

Changing the tonic must update:
- Note labels.
- Solfege labels.
- Scale information.
- Related music information.

Changing the tonic must not require rebuilding the piano UI.

### 5.6 Keyboard Customization

The application should eventually support:

- Custom computer keyboard mapping.
- Custom piano key range.
- Custom octave range.
- Label visibility.
- Keyboard appearance.
- Saved keyboard configurations.

### 5.7 Local Persistence

The application must remember user preferences locally.

Initial storage:
- localStorage.

Future storage:
- IndexedDB for more complex practice data and configurations.

No authentication or backend is required.

## 6. Music Theory Architecture

Music theory calculations must be independent from React components.

Recommended modules:

- Note system.
- MIDI conversion.
- Pitch and frequency calculation.
- Interval calculation.
- Scale generation.
- Key configuration.
- Solfege conversion.
- Octave identification.
- Note spelling.

Use MIDI note numbers as the primary representation of individual pitches.

A note must be identified by both pitch class and octave.

For example:
- G3
- G4
- G5

These are different pitches even though they share the same note name.

## 7. Application Architecture

Use modular architecture.

Main modules:

### UI Layer
Responsible for rendering the interface and receiving user interaction.

### Music Engine
Responsible for:
- Notes.
- Scales.
- Keys.
- Solfege.
- Octaves.
- MIDI calculations.

### Audio Engine
Responsible for:
- Piano sampler.
- Audio initialization.
- Note playback.
- Note release.
- Volume.
- Audio resource management.

### Keyboard Engine
Responsible for:
- Computer keyboard input.
- Virtual piano input.
- Key mapping.
- Simultaneous key handling.

### State Management
Responsible for:
- Music configuration.
- Piano configuration.
- Active notes.
- User preferences.

### Storage Layer
Responsible for:
- Saving preferences.
- Loading configurations.
- Persisting settings.

## 8. Development Roadmap

### Phase 1 — Core Piano Engine
- Project initialization.
- React + TypeScript + Vite.
- Tone.js integration.
- Piano sampler.
- Virtual piano UI.
- Computer keyboard input.
- Mouse and touch input.
- Note press and release.
- Polyphonic playback.

### Phase 2 — Music Theory Engine
- 12 musical pitch classes.
- MIDI note system.
- Major and minor scales.
- Movable Do.
- Solfege mapping.
- Lower, normal, and higher octave notation.
- Key selector.
- Dynamic note labels.

### Phase 3 — Customization & Practice
- Custom keyboard mapping.
- Octave configuration.
- Piano appearance settings.
- Display settings.
- Local persistence.
- Practice presets.

### Phase 4 — Advanced Vocal Practice
- SATB practice modes.
- Numeric notation.
- Song melody input.
- Melody playback.
- Tempo control.
- Metronome.
- Chord practice.
- Interval training.

### Phase 5 — Distribution
- PWA support.
- Offline asset caching.
- Production build.
- Tauri desktop packaging.
- Installation and distribution.

## 9. Non-Functional Requirements

### Performance
- Responsive keyboard interactions.
- Minimal audio latency.
- Efficient audio sample loading.
- No unnecessary component re-rendering during note playback.

### Reliability
- Correct note-to-frequency mapping.
- Correct note release.
- No stuck notes.
- Consistent keyboard input handling.

### Maintainability
- Modular architecture.
- Reusable components.
- Strict TypeScript types.
- Clear naming conventions.
- Testable music and audio logic.

### Privacy
- No account requirement.
- No external user data transmission.
- User preferences stored locally.

## 10. Development Rules

1. Follow the approved architecture.
2. Complete one development phase before proceeding to the next.
3. Do not implement future-phase features prematurely.
4. Keep music theory logic independent of UI.
5. Keep audio playback logic independent of UI.
6. Use reusable components.
7. Write tests for important music calculations and audio interactions.
8. Document significant architecture decisions.
9. Do not introduce backend services without a clear requirement.
10. Update project documentation when architecture or requirements change.

## 11. Definition of Success

The initial product is successful when:

- Users can play piano notes.
- Users can play notes using their computer keyboard.
- Users can play multiple notes simultaneously.
- Piano samples sound correctly.
- Notes stop when input is released.
- The application works in supported desktop and mobile browsers.
- The architecture supports the next development phases.

## 12. Current Development Status

**Current Phase:** Phase 3 — Customization & Practice (Milestone 3.1 Completed)

**Status:** In Progress — Ready for Milestone 3.2 (Keyboard Mapping Customization)

**Backend:** Not required

**Primary Development Priority:** Phase 3.1 settings architecture, data models, validation, and versioned storage layer are complete; proceed incrementally through Milestones 3.2–3.7.