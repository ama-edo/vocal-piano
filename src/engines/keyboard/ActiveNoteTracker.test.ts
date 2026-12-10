import { describe, expect, it } from 'vitest'
import { ActiveNoteTracker } from './ActiveNoteTracker'

describe('ActiveNoteTracker', () => {
  it('activates on first press and deactivates on last release', () => {
    const tracker = new ActiveNoteTracker()
    expect(tracker.press(60, 'keyboard:KeyA')).toBe(true)
    expect(tracker.press(60, 'pointer:1')).toBe(false)
    expect(tracker.release(60, 'keyboard:KeyA')).toBe(false)
    expect(tracker.isActive(60)).toBe(true)
    expect(tracker.release(60, 'pointer:1')).toBe(true)
    expect(tracker.isActive(60)).toBe(false)
  })

  it('is idempotent for repeated presses from the same source', () => {
    const tracker = new ActiveNoteTracker()
    expect(tracker.press(60, 'pointer:1')).toBe(true)
    expect(tracker.press(60, 'pointer:1')).toBe(false)
    expect(tracker.release(60, 'pointer:1')).toBe(true)
  })

  it('ignores releases from sources that do not hold the note', () => {
    const tracker = new ActiveNoteTracker()
    tracker.press(60, 'pointer:1')
    expect(tracker.release(60, 'pointer:2')).toBe(false)
    expect(tracker.release(61, 'pointer:1')).toBe(false)
    expect(tracker.isActive(60)).toBe(true)
  })

  it('releases every note held by a source', () => {
    const tracker = new ActiveNoteTracker()
    tracker.press(60, 'pointer:1')
    tracker.press(62, 'pointer:1')
    tracker.press(62, 'keyboard:KeyS')
    expect(tracker.releaseSource('pointer:1')).toEqual([60])
    expect(tracker.getActiveNotes()).toEqual([62])
  })

  it('releases everything', () => {
    const tracker = new ActiveNoteTracker()
    tracker.press(60, 'a')
    tracker.press(64, 'b')
    expect(tracker.releaseAll().sort()).toEqual([60, 64])
    expect(tracker.getActiveNotes()).toEqual([])
  })
})
