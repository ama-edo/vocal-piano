# PHASE 3 — CUSTOMIZATION & PRACTICE

## 1. Overview

Phase 3 focuses on customization and practice-oriented features for Virtual Piano & Vocal Practice.

The objective is to make the virtual piano more flexible for different users, musical preferences, and vocal practice needs.

Phase 3 builds on the existing Core Piano Engine from Phase 1 and Music Theory Engine from Phase 2.

The application remains local-first. No backend or cloud synchronization is required.

## 2. Main Objectives

1. Allow users to customize physical keyboard mapping.
2. Allow users to configure the piano's visible octave range.
3. Allow users to customize piano key labels.
4. Persist user preferences locally.
5. Introduce reusable practice presets.
6. Maintain compatibility with the existing Music Engine and Audio Engine.

## 3. Keyboard Customization

### 3.1 Physical Keyboard Mapping

Users should be able to customize which physical keyboard keys trigger piano notes.

Requirements:
- Display the current keyboard mapping.
- Allow users to assign a physical key to a piano note.
- Allow users to change an existing assignment.
- Detect duplicate assignments.
- Prevent unsupported keys from being assigned.
- Provide a reset-to-default option.
- Handle keydown and keyup correctly.
- Prevent stuck notes when the window loses focus.

### 3.2 Default Mapping

The application may retain the existing default mapping:

| Keyboard | Piano Note |
|---|---|
| A | C4 |
| W | C#4 |
| S | D4 |
| E | D#4 |
| D | E4 |
| F | F4 |
| T | F#4 |
| G | G4 |
| Y | G#4 |
| H | A4 |
| U | A#4 |
| J | B4 |
| K | C5 |

The default mapping must be configurable rather than hardcoded into the piano components.

## 4. Piano Octave Range

Users should be able to configure the visible piano range.

Requirements:
- Configure the lowest visible octave.
- Configure the highest visible octave.
- Validate that the highest octave is not lower than the lowest octave.
- Update the piano keyboard dynamically.
- Preserve note accuracy when the range changes.
- Avoid recreating or unnecessarily resetting the Audio Engine.

The default range remains C3–C6 unless the existing Phase 1 implementation defines another intentional default.

Changing the visible range must not change the pitch of existing MIDI notes.

## 5. Display Customization

### 5.1 Label Display Modes

Users can choose how notes are displayed.

Supported modes:

- Note name only: C, D, E, F, G, A, B.
- Solfege only: Do, Re, Mi, Fa, Sol, La, Si.
- Both: C / Do, D / Re, E / Mi.
- No labels.

### 5.2 Additional Display Settings

Requirements:
- Configure sharp or flat spelling preference.
- Configure solfege convention for minor keys.
- Configure reference Do.
- Support lower, normal, and higher octave indicators.
- Update labels whenever Music Engine configuration changes.

The display layer must consume data from the Music Engine instead of implementing independent music theory calculations.

## 6. Practice Presets

Practice presets allow users to save and reuse a group of piano and music configuration settings.

### 6.1 Preset Data

Suggested interface:

`PracticePreset`

- id: string
- name: string
- description?: string
- keyConfig: MusicKeyConfig
- keyboardConfig: KeyboardConfig
- pianoRange: PianoRangeConfig
- displayConfig: DisplayConfig
- createdAt: string
- updatedAt: string

Adapt the interface to the existing types from Phase 1 and Phase 2. Avoid duplicating existing configuration types.

### 6.2 Preset Operations

Users should be able to:

- Create a preset from current settings.
- View saved presets.
- Apply a saved preset.
- Rename a preset.
- Delete a preset.
- Reset current settings to defaults.

Applying a preset should update the relevant configuration stores together.

It must not interrupt active audio unexpectedly or alter the actual pitch of an already-playing note.

### 6.3 Example Presets

Examples that can be created by users:

**Choir Practice — G Major**
- Tonic: G
- Scale: Major
- Reference Do: G4
- Label: Both
- Piano range: C3–C6

**Choir Practice — F Major**
- Tonic: F
- Scale: Major
- Reference Do: F4
- Label: Both

**Vocal Warm-up — C Major**
- Tonic: C
- Scale: Major
- Reference Do: C4
- Label: Solfege only

These are example configurations, not mandatory built-in presets.

## 7. Local Persistence

Persist the following settings:

- Keyboard mapping.
- Piano octave range.
- Display preferences.
- Music key configuration.
- Saved practice presets.
- Other user customization preferences.

Use localStorage initially, following the existing project's storage architecture.

Requirements:
- Load settings when the application starts.
- Save changes when settings are updated.
- Provide default values when no saved settings exist.
- Handle invalid or outdated stored data safely.
- Introduce a storage version or migration strategy where appropriate.

Do not persist transient states such as currently pressed piano keys.

## 8. UI Components

Suggested components:

### Keyboard
- KeyboardMappingSettings
- KeyboardKeyAssignment
- KeyboardMappingReset

### Piano Range
- PianoRangeSettings
- OctaveRangeSelector

### Display
- DisplaySettings
- NoteLabelSelector
- AccidentalPreferenceSelector
- MinorSolfegeSelector
- ReferenceDoSelector

### Practice Presets
- PracticePresetList
- PracticePresetCard
- CreatePresetDialog
- EditPresetDialog
- DeletePresetDialog

Adapt component names and locations to the existing application architecture.

## 9. Suggested Folder Structure

This is a proposed structure. Reuse existing folders and modules whenever possible.

`src/`
- `components/`
  - `settings/`
    - `KeyboardMappingSettings.tsx`
    - `PianoRangeSettings.tsx`
    - `DisplaySettings.tsx`
  - `practice/`
    - `PracticePresetList.tsx`
    - `PracticePresetCard.tsx`
    - `CreatePresetDialog.tsx`
- `stores/`
  - `useKeyboardStore.ts`
  - `usePianoSettingsStore.ts`
  - `useMusicStore.ts` (existing)
  - `usePracticePresetStore.ts`
- `engines/`
  - `keyboard/` (existing or adapted)
  - `music/` (existing)
  - `audio/` (existing)
- `types/`
  - `keyboard.ts`
  - `settings.ts`
  - `practice.ts`
- `services/`
  - `settingsStorage.ts`
  - `practicePresetStorage.ts`

Do not create duplicate stores or engines if equivalent modules already exist.

## 10. Testing Requirements

### Keyboard Mapping
- Default mapping works.
- Custom mapping triggers the correct MIDI note.
- Duplicate assignments are detected.
- Reset restores the default mapping.
- Keydown and keyup behavior remains correct.
- Losing window focus does not leave stuck notes.

### Piano Range
- Changing the range updates visible piano keys.
- Invalid ranges are rejected.
- MIDI note values remain correct.

### Display
- Note-only mode works.
- Solfege-only mode works.
- Combined mode works.
- Hidden labels work.
- Changing key updates solfege labels.
- Changing reference Do updates octave indicators.

### Persistence
- Settings survive application reload.
- Missing settings use defaults.
- Invalid stored settings are handled safely.
- Existing saved settings can be migrated when the storage schema changes.

### Practice Presets
- Create, rename, apply, and delete operations work.
- Presets retain their configuration after reload.
- Applying a preset updates all related settings consistently.

## 11. Out of Scope

The following features are reserved for later phases:

- Microphone input and pitch detection.
- Automatic vocal pitch analysis.
- Real-time pitch correction.
- SATB vocal arrangement tools.
- Song library and song notation editor.
- Song playback and accompaniment.
- Advanced metronome and rhythm training.
- Cloud synchronization.
- User accounts and backend services.

## 12. Acceptance Criteria

Phase 3 is complete when:

1. Users can customize physical keyboard mapping.
2. Users can configure the visible piano octave range.
3. Users can choose their preferred note label display.
4. Music Theory settings remain integrated with Phase 2.
5. User preferences persist locally.
6. Users can create, edit, apply, and delete practice presets.
7. Existing piano audio and Music Engine functionality remain stable.
8. Automated tests cover the important functionality.
9. The application works on both web and desktop-compatible layouts.

## 13. Recommended Implementation Order

Implement one milestone at a time.

- [x] 3.1 — Settings Architecture & Data Models
- [ ] 3.2 — Keyboard Mapping Customization
- [ ] 3.3 — Piano Octave Range Settings
- [ ] 3.4 — Note Display Customization
- [ ] 3.5 — Local Settings Persistence
- [ ] 3.6 — Practice Preset Management
- [ ] 3.7 — Integration Testing & Refinement

## 14. Completion Report

When Phase 3 is complete, document:

- Implemented features.
- New or modified components.
- New or modified stores.
- Storage implementation.
- Test results.
- Known limitations.
- Recommendations for Phase 4.

**Phase 3 Status: In Progress (Milestone 3.1 Completed)**