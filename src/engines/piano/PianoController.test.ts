import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AudioState } from '../../types/audio'
import { PianoController, type PianoAudioPort } from './PianoController'

function createAudio(status: AudioState['status'] = 'ready') {
  const holder: { state: AudioState } = { state: { status, error: null } }
  const audio = {
    get state(): AudioState {
      return holder.state
    },
    set state(value: AudioState) {
      holder.state = value
    },
    getState: vi.fn((): AudioState => holder.state),
    initialize: vi.fn(() => Promise.resolve()),
    playNote: vi.fn(() => true),
    releaseNote: vi.fn(() => true),
    releaseAll: vi.fn(),
  } satisfies PianoAudioPort & { state: AudioState }
  return audio
}

describe('PianoController', () => {
  let audio: ReturnType<typeof createAudio>
  let onActiveChange: ReturnType<typeof vi.fn<(midi: number, active: boolean) => void>>
  let controller: PianoController

  beforeEach(() => {
    audio = createAudio()
    onActiveChange = vi.fn<(midi: number, active: boolean) => void>()
    controller = new PianoController({ audio, onActiveChange, velocity: 0.7 })
  })

  it('plays the correct note name for a MIDI number', () => {
    controller.noteOn(61, 'pointer:1')
    expect(audio.playNote).toHaveBeenCalledWith('C#4', 0.7)
    expect(onActiveChange).toHaveBeenCalledWith(61, true)
  })

  it('releases on note off', () => {
    controller.noteOn(60, 'pointer:1')
    controller.noteOff(60, 'pointer:1')
    expect(audio.releaseNote).toHaveBeenCalledWith('C4')
    expect(onActiveChange).toHaveBeenLastCalledWith(60, false)
  })

  it('merges sources: no duplicate trigger, release only after the last source', () => {
    controller.noteOn(60, 'keyboard:KeyA')
    controller.noteOn(60, 'pointer:1')
    expect(audio.playNote).toHaveBeenCalledTimes(1)

    controller.noteOff(60, 'keyboard:KeyA')
    expect(audio.releaseNote).not.toHaveBeenCalled()
    controller.noteOff(60, 'pointer:1')
    expect(audio.releaseNote).toHaveBeenCalledTimes(1)
  })

  it('auto-initializes audio on first press when idle (without playing)', () => {
    audio.state = { status: 'idle', error: null }
    controller.noteOn(60, 'keyboard:KeyA')
    expect(audio.initialize).toHaveBeenCalledOnce()
    expect(audio.playNote).not.toHaveBeenCalled()
    expect(onActiveChange).toHaveBeenCalledWith(60, true)
  })

  it('does not re-initialize while loading', () => {
    audio.state = { status: 'loading', error: null }
    controller.noteOn(60, 'keyboard:KeyA')
    expect(audio.initialize).not.toHaveBeenCalled()
  })

  it('releaseSource releases only that source', () => {
    controller.noteOn(60, 'pointer:1')
    controller.noteOn(64, 'pointer:2')
    controller.releaseSource('pointer:1')
    expect(audio.releaseNote).toHaveBeenCalledExactlyOnceWith('C4')
    expect(controller.isActive(64)).toBe(true)
  })

  it('releaseAll clears every active note', () => {
    controller.noteOn(60, 'pointer:1')
    controller.noteOn(64, 'keyboard:KeyD')
    controller.releaseAll()
    expect(controller.isActive(60)).toBe(false)
    expect(controller.isActive(64)).toBe(false)
    expect(audio.releaseAll).toHaveBeenCalledOnce()
  })
})
