import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { audioEngine, pianoController } from './runtime/pianoRuntime'
import { STORAGE_KEYS } from './services/settingsStorage'
import { useKeyboardStore } from './stores/useKeyboardStore'
import { DEFAULT_MUSIC_SETTINGS, MUSIC_SETTINGS_STORAGE_KEY, useMusicStore } from './stores/useMusicStore'
import { usePianoStore } from './stores/usePianoStore'
import { usePracticePresetStore } from './stores/usePracticePresetStore'
import { useSettingsStore } from './stores/useSettingsStore'
import { createdFakeSamplers, latestFakeSampler } from './test/fakeSampler'

const initialPianoState = usePianoStore.getState()
const initialSettingsState = useSettingsStore.getState()

function getKey(note: string): HTMLElement {
  return screen.getByRole('button', { name: note })
}

function keyboard(type: 'keyDown' | 'keyUp', code: string, init: KeyboardEventInit = {}) {
  act(() => {
    fireEvent[type](window, { code, ...init })
  })
}

async function enableSound() {
  fireEvent.click(screen.getAllByRole('button', { name: 'Enable sound' })[0])
  await waitFor(() =>
    expect(screen.getAllByTestId('audio-status')[0]).toHaveAttribute('data-status', 'ready'),
  )
  return latestFakeSampler()
}

describe('App (piano UI)', () => {
  beforeEach(() => {
    localStorage.clear()
    usePianoStore.setState({ ...initialPianoState, activeNotes: new Set() }, true)
    useSettingsStore.setState(initialSettingsState, true)
    useMusicStore.setState(DEFAULT_MUSIC_SETTINGS)
    useKeyboardStore.getState().resetMapping()
    useKeyboardStore.getState().setCapturingKey(false)
    usePracticePresetStore.getState().setPresets([])
  })

  afterEach(() => {
    pianoController.releaseAll()
    audioEngine.dispose()
  })

  it('renders the default C3–C6 keyboard in musical order', () => {
    render(<App />)
    const keys = screen.getAllByRole('button', { pressed: false })
    const noteNames = keys.map((key) => key.dataset.note).filter(Boolean)
    expect(noteNames).toHaveLength(37)
    // White keys first in DOM, then black keys (absolutely positioned).
    expect(noteNames.slice(0, 3)).toEqual(['C3', 'D3', 'E3'])
    expect(screen.getByTestId('range-label')).toHaveTextContent('C3–C6')
    expect(getKey('C4')).toHaveTextContent('A')
  })

  it('shows loading then ready state after enabling sound', async () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Enable sound' })[0])
    await waitFor(() => expect(screen.getAllByText('Sound ready').length).toBeGreaterThan(0))
    expect(audioEngine.isReady()).toBe(true)
  })

  it('mouse press plays the note with visual feedback; release stops it', async () => {
    render(<App />)
    const sampler = await enableSound()
    const key = getKey('E4')

    fireEvent.pointerDown(key, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 })
    expect(key).toHaveAttribute('aria-pressed', 'true')
    expect(sampler.callsOf('triggerAttack')).toEqual([['E4', 0.8]])

    fireEvent.pointerUp(key, { pointerId: 1, pointerType: 'mouse' })
    expect(key).toHaveAttribute('aria-pressed', 'false')
    expect(sampler.callsOf('triggerRelease')).toEqual([['E4']])
  })

  it('ignores right mouse button', async () => {
    render(<App />)
    const sampler = await enableSound()
    fireEvent.pointerDown(getKey('E4'), { pointerId: 1, pointerType: 'mouse', button: 2 })
    expect(sampler.callsOf('triggerAttack')).toHaveLength(0)
  })

  it('touch: multi-touch chord, pointer cancel and leave release notes', async () => {
    render(<App />)
    const sampler = await enableSound()
    const c4 = getKey('C4')
    const e4 = getKey('E4')
    const g4 = getKey('G4')

    fireEvent.pointerDown(c4, { pointerId: 11, pointerType: 'touch', buttons: 1 })
    fireEvent.pointerDown(e4, { pointerId: 12, pointerType: 'touch', buttons: 1 })
    fireEvent.pointerDown(g4, { pointerId: 13, pointerType: 'touch', buttons: 1 })
    expect(sampler.callsOf('triggerAttack').map(([note]) => note)).toEqual(['C4', 'E4', 'G4'])
    expect(usePianoStore.getState().activeNotes.size).toBe(3)

    fireEvent.pointerCancel(c4, { pointerId: 11, pointerType: 'touch' })
    fireEvent.pointerLeave(e4, { pointerId: 12, pointerType: 'touch' })
    fireEvent.pointerUp(g4, { pointerId: 13, pointerType: 'touch' })
    expect(sampler.callsOf('triggerRelease').map(([note]) => note)).toEqual(['C4', 'E4', 'G4'])
    expect(usePianoStore.getState().activeNotes.size).toBe(0)
  })

  it('glissando: entering another key while pressed moves the note', async () => {
    render(<App />)
    const sampler = await enableSound()
    const c4 = getKey('C4')
    const d4 = getKey('D4')

    fireEvent.pointerDown(c4, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 })
    fireEvent.pointerLeave(c4, { pointerId: 1, pointerType: 'mouse', buttons: 1 })
    fireEvent.pointerEnter(d4, { pointerId: 1, pointerType: 'mouse', buttons: 1 })
    expect(sampler.callsOf('triggerAttack').map(([note]) => note)).toEqual(['C4', 'D4'])
    expect(c4).toHaveAttribute('aria-pressed', 'false')
    expect(d4).toHaveAttribute('aria-pressed', 'true')

    // Hovering without a pressed button does nothing.
    fireEvent.pointerEnter(getKey('E4'), { pointerId: 1, pointerType: 'mouse', buttons: 0 })
    expect(sampler.callsOf('triggerAttack')).toHaveLength(2)
  })

  it('pointer released outside the piano still releases the note', async () => {
    render(<App />)
    const sampler = await enableSound()
    fireEvent.pointerDown(getKey('A3'), { pointerId: 5, pointerType: 'touch', buttons: 1 })
    act(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 5 }))
    })
    expect(sampler.callsOf('triggerRelease')).toEqual([['A3']])
  })

  it('computer keyboard plays notes, highlights keys and ignores repeats', async () => {
    render(<App />)
    const sampler = await enableSound()

    keyboard('keyDown', 'KeyA')
    keyboard('keyDown', 'KeyA', { repeat: true })
    keyboard('keyDown', 'KeyD')
    expect(sampler.callsOf('triggerAttack').map(([note]) => note)).toEqual(['C4', 'E4'])
    expect(getKey('C4')).toHaveAttribute('aria-pressed', 'true')
    expect(getKey('E4')).toHaveAttribute('aria-pressed', 'true')

    keyboard('keyUp', 'KeyA')
    expect(getKey('C4')).toHaveAttribute('aria-pressed', 'false')
    expect(sampler.callsOf('triggerRelease')).toEqual([['C4']])
  })

  it('window blur releases keyboard notes (no stuck notes)', async () => {
    render(<App />)
    const sampler = await enableSound()
    keyboard('keyDown', 'KeyA')
    keyboard('keyDown', 'KeyG')
    act(() => {
      window.dispatchEvent(new Event('blur'))
    })
    expect(sampler.callsOf('triggerRelease').map(([note]) => note)).toEqual(['C4', 'G4'])
    expect(usePianoStore.getState().activeNotes.size).toBe(0)
  })

  it('first key press auto-initializes audio', async () => {
    render(<App />)
    keyboard('keyDown', 'KeyA')
    await waitFor(() => expect(audioEngine.isReady()).toBe(true))
  })

  it('volume slider updates the audio engine', async () => {
    render(<App />)
    const sampler = await enableSound()
    const slider = screen.getByRole('slider', { name: /volume/i })

    fireEvent.change(slider, { target: { value: '25' } })
    expect(audioEngine.getVolume()).toBe(0.25)
    expect(sampler.volumeDb).toBeCloseTo(20 * Math.log10(0.25))
    expect(screen.getByText('25%')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '0' } })
    expect(sampler.volumeDb).toBe(-Infinity)
  })

  it('octave controls change the visible range without recreating audio or shifting MIDI', async () => {
    render(<App />)
    const sampler = await enableSound()
    expect(createdFakeSamplers).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: /shift range up/i }))
    expect(screen.getByTestId('range-label')).toHaveTextContent('C4–C7')
    expect(screen.queryByRole('button', { name: 'C3' })).not.toBeInTheDocument()

    // Invalid range (highest <= lowest) is rejected
    fireEvent.change(screen.getByLabelText('Highest octave'), { target: { value: '4' } })
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByTestId('range-label')).toHaveTextContent('C4–C7')

    // Valid range C4–C5 renders 13 keys and keeps C4 at MIDI 60
    fireEvent.change(screen.getByLabelText('Highest octave'), { target: { value: '5' } })
    expect(screen.getByTestId('range-label')).toHaveTextContent('C4–C5')
    expect(screen.getAllByRole('button', { pressed: false }).filter((el) => el.dataset.note))
      .toHaveLength(13)

    const c4 = getKey('C4')
    expect(c4).toHaveAttribute('data-midi', '60')
    fireEvent.pointerDown(c4, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 })
    expect(sampler.callsOf('triggerAttack')).toEqual([['C4', 0.8]])
    // AudioEngine sampler was never recreated
    expect(createdFakeSamplers).toHaveLength(1)
  })

  it('display settings switch between Both, Note, Solfege, None and keyboard hints', () => {
    render(<App />)
    const d4 = getKey('D4')
    expect(d4).toHaveTextContent('D')
    expect(d4).toHaveTextContent('Re')
    expect(d4).toHaveTextContent('S')

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByLabelText('Show keyboard keys'))

    // Both mode (without keyboard hint)
    expect(d4).toHaveTextContent('ReD')

    // Note-only mode
    fireEvent.click(screen.getByRole('radio', { name: 'Note' }))
    expect(d4).toHaveTextContent('D')
    expect(d4).not.toHaveTextContent('Re')

    // Solfege-only mode
    fireEvent.click(screen.getByRole('radio', { name: 'Solfege' }))
    expect(d4).toHaveTextContent('Re')
    expect(d4).not.toHaveTextContent('D')

    // Hidden / None mode
    fireEvent.click(screen.getByRole('radio', { name: 'None' }))
    expect(d4).toHaveTextContent('')
  })
})

describe('App (music theory integration)', () => {
  beforeEach(() => {
    localStorage.clear()
    usePianoStore.setState({ ...initialPianoState, activeNotes: new Set() }, true)
    useSettingsStore.setState(initialSettingsState, true)
    useMusicStore.setState(DEFAULT_MUSIC_SETTINGS)
    useKeyboardStore.getState().resetMapping()
    useKeyboardStore.getState().setCapturingKey(false)
    usePracticePresetStore.getState().setPresets([])
  })

  afterEach(() => {
    pianoController.releaseAll()
    audioEngine.dispose()
  })

  it('changing tonic updates piano labels and scale summary', () => {
    render(<App />)
    expect(getKey('C4')).toHaveAttribute('data-solfege', 'Do')

    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'G' } })
    expect(screen.getByTestId('key-name')).toHaveTextContent('G Major')
    expect(getKey('G4')).toHaveAttribute('data-solfege', 'Do')
    expect(getKey('B4')).toHaveAttribute('data-solfege', 'Mi')
    expect(getKey('F#4')).toHaveAttribute('data-solfege', 'Si')
  })

  it('changing scale and minor solfege convention updates solfege interpretation', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'A' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Minor' }))

    expect(screen.getByTestId('key-name')).toHaveTextContent('A Natural Minor')
    // Default minor convention is La-based: A = La, C = Do.
    expect(getKey('A4')).toHaveAttribute('data-solfege', 'La')
    expect(getKey('C5')).toHaveAttribute('data-solfege', 'Do')

    fireEvent.click(screen.getByRole('radio', { name: 'Do-based' }))
    expect(getKey('A4')).toHaveAttribute('data-solfege', 'Do')
    expect(getKey('C5')).toHaveAttribute('data-solfege', 'Me')
  })

  it('changing reference Do updates octave notation without changing solfege', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'G' } })
    expect(getKey('G4')).toHaveAttribute('data-octave-position', '0')
    expect(getKey('G3')).toHaveAttribute('data-octave-position', '-1')
    expect(getKey('G5')).toHaveAttribute('data-octave-position', '1')

    // Change reference Do to G3 (MIDI 55)
    fireEvent.change(screen.getByLabelText('Reference Do'), { target: { value: '55' } })
    expect(getKey('G3')).toHaveAttribute('data-octave-position', '0')
    expect(getKey('G4')).toHaveAttribute('data-octave-position', '1')
    expect(getKey('G5')).toHaveAttribute('data-octave-position', '2')
    expect(getKey('G4')).toHaveAttribute('data-solfege', 'Do')
  })

  it('changing accidental preference updates note spelling and chromatic solfege', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('radio', { name: '♭' }))
    const db4 = getKey('Db4')
    expect(db4).toHaveAttribute('data-midi', '61')
    expect(db4).toHaveAttribute('data-solfege', 'Ra')
    expect(db4).toHaveTextContent('Db')

    fireEvent.click(screen.getByRole('radio', { name: '♯' }))
    const cs4 = getKey('C#4')
    expect(cs4).toHaveAttribute('data-midi', '61')
    expect(cs4).toHaveAttribute('data-solfege', 'Di')
    expect(cs4).toHaveTextContent('C#')
  })

  it('audio playback remains unchanged when music configuration changes', async () => {
    render(<App />)
    const sampler = await enableSound()

    // Change tonic to G, accidental preference to flat, scale to minor.
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'G' } })
    fireEvent.click(screen.getByRole('radio', { name: '♭' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Minor' }))

    // Physical key W (MIDI 61) and clicking the MIDI 61 key both play C#4 on the sampler.
    const key61 = getKey('Db4')
    expect(key61).toHaveAttribute('data-midi', '61')
    fireEvent.pointerDown(key61, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 })
    expect(sampler.callsOf('triggerAttack')).toEqual([['C#4', 0.8]])
    fireEvent.pointerUp(key61, { pointerId: 1, pointerType: 'mouse' })
    expect(sampler.callsOf('triggerRelease')).toEqual([['C#4']])
  })

  it('persists music settings to localStorage without persisting active notes', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'D' } })
    fireEvent.click(screen.getByRole('radio', { name: 'Minor' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Do-based' }))

    const raw = localStorage.getItem(MUSIC_SETTINGS_STORAGE_KEY)
    expect(raw).not.toBeNull()
    const parsed = JSON.parse(raw!)
    expect(parsed.state).toEqual({
      tonic: 'D',
      scaleType: 'natural-minor',
      minorSolfegeConvention: 'do-based',
      referenceDoMidi: 60,
      accidentalPreference: 'auto',
    })
    expect(parsed.state).not.toHaveProperty('activeNotes')
  })

  it('customizing keyboard mapping updates hints and plays the custom MIDI note', async () => {
    render(<App />)
    const sampler = await enableSound()

    fireEvent.click(screen.getByRole('button', { name: 'Keyboard mapping' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change key for C4' }))

    // Pressing Z during capture binds Z -> C4 without triggering audio playback.
    keyboard('keyDown', 'KeyZ')
    expect(sampler.callsOf('triggerAttack')).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(getKey('C4')).toHaveTextContent('Z')

    // Old key A no longer triggers C4; new key Z does.
    keyboard('keyDown', 'KeyA')
    expect(sampler.callsOf('triggerAttack')).toHaveLength(0)

    keyboard('keyDown', 'KeyZ')
    expect(sampler.callsOf('triggerAttack')).toEqual([['C4', 0.8]])
    keyboard('keyUp', 'KeyZ')
    expect(sampler.callsOf('triggerRelease')).toEqual([['C4']])
  })

  it('persists keyboard, range, and display settings without persisting transient state', () => {
    render(<App />)

    // Update range, display, and keyboard mapping
    fireEvent.change(screen.getByLabelText('Lowest octave'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Solfege' }))
    fireEvent.click(screen.getByRole('button', { name: 'Keyboard mapping' }))
    fireEvent.click(screen.getByRole('button', { name: 'Change key for C4' }))
    keyboard('keyDown', 'KeyZ')

    const rangeRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.pianoRange)!)
    expect(rangeRaw.data).toEqual({ startOctave: 2, endOctave: 6 })
    expect(rangeRaw.data).not.toHaveProperty('activeNotes')
    expect(rangeRaw.data).not.toHaveProperty('audioStatus')

    const displayRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.display)!)
    expect(displayRaw.data).toEqual({ labelDisplayMode: 'solfege', showKeyboardHints: true })

    const keyboardRaw = JSON.parse(localStorage.getItem(STORAGE_KEYS.keyboard)!)
    expect(keyboardRaw.data.mapping.KeyZ).toBe(60)
    expect(keyboardRaw.data).not.toHaveProperty('isCapturingKey')
  })

  it('applying a preset updates all settings without interrupting active audio', async () => {
    render(<App />)
    const sampler = await enableSound()

    // Configure G Major + C2–C5, save preset, then reset back to defaults
    fireEvent.change(screen.getByLabelText('Key'), { target: { value: 'G' } })
    fireEvent.change(screen.getByLabelText('Lowest octave'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Practice presets' }))
    fireEvent.click(screen.getByRole('button', { name: /save current settings/i }))
    fireEvent.change(screen.getByLabelText('Preset name'), { target: { value: 'G Major Choir' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save preset' }))
    fireEvent.click(screen.getByRole('button', { name: /reset all settings/i }))

    // Hold a note via pointer (C4) while applying the preset
    const c4 = getKey('C4')
    fireEvent.pointerDown(c4, { pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1 })
    expect(sampler.callsOf('triggerAttack')).toEqual([['C4', 0.8]])

    fireEvent.click(screen.getByRole('button', { name: 'Apply preset G Major Choir' }))

    // Settings updated consistently
    expect(screen.getByTestId('key-name')).toHaveTextContent('G Major')
    expect(screen.getByTestId('range-label')).toHaveTextContent('C2–C6')
    // Active audio note was NOT interrupted or released
    expect(sampler.callsOf('triggerRelease')).toHaveLength(0)
    expect(sampler.callsOf('releaseAll')).toHaveLength(0)
  })

  it('typing inside the preset dialog does not trigger piano notes', async () => {
    render(<App />)
    const sampler = await enableSound()

    fireEvent.click(screen.getByRole('button', { name: 'Practice presets' }))
    fireEvent.click(screen.getByRole('button', { name: /save current settings/i }))

    const nameInput = screen.getByLabelText('Preset name')
    fireEvent.keyDown(nameInput, { code: 'KeyA' })
    fireEvent.keyDown(nameInput, { code: 'KeyG' })
    expect(sampler.callsOf('triggerAttack')).toHaveLength(0)
  })
})
