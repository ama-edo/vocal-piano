import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { audioEngine, pianoController } from './runtime/pianoRuntime'
import { usePianoStore } from './stores/usePianoStore'
import { useSettingsStore } from './stores/useSettingsStore'
import { latestFakeSampler } from './test/fakeSampler'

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
    usePianoStore.setState({ ...initialPianoState, activeNotes: new Set() }, true)
    useSettingsStore.setState(initialSettingsState, true)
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

  it('octave controls change the visible range', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /shift range up/i }))
    expect(screen.getByTestId('range-label')).toHaveTextContent('C4–C7')
    expect(screen.queryByRole('button', { name: 'C3' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Number of octaves'), { target: { value: '1' } })
    expect(screen.getByTestId('range-label')).toHaveTextContent('C4–C5')
    expect(screen.getAllByRole('button', { pressed: false }).filter((el) => el.dataset.note))
      .toHaveLength(13)
  })

  it('settings toggle note labels and keyboard hints', () => {
    render(<App />)
    expect(getKey('D4')).toHaveTextContent('D4')
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByLabelText('Show note names'))
    fireEvent.click(screen.getByLabelText('Show keyboard keys'))
    expect(getKey('D4')).not.toHaveTextContent('D4')
    expect(getKey('D4')).not.toHaveTextContent('S')
  })
})
