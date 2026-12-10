import type { InputSourceId } from '../../types/piano'

/**
 * Tracks which input sources hold which notes.
 *
 * A note becomes active on its first press and inactive only when the last
 * source holding it lets go — so mouse + keyboard on the same note never
 * causes duplicate triggers or premature releases.
 */
export class ActiveNoteTracker {
  private readonly holders = new Map<number, Set<InputSourceId>>()

  /** Returns true if the note just became active. */
  press(midi: number, source: InputSourceId): boolean {
    const sources = this.holders.get(midi)
    if (sources) {
      sources.add(source)
      return false
    }
    this.holders.set(midi, new Set([source]))
    return true
  }

  /** Returns true if the note just became inactive. */
  release(midi: number, source: InputSourceId): boolean {
    const sources = this.holders.get(midi)
    if (!sources || !sources.delete(source)) return false
    if (sources.size > 0) return false
    this.holders.delete(midi)
    return true
  }

  /** Releases every note held by `source`; returns notes that became inactive. */
  releaseSource(source: InputSourceId): number[] {
    const released: number[] = []
    for (const [midi, sources] of [...this.holders]) {
      if (sources.has(source) && this.release(midi, source)) released.push(midi)
    }
    return released
  }

  releaseAll(): number[] {
    const released = [...this.holders.keys()]
    this.holders.clear()
    return released
  }

  isActive(midi: number): boolean {
    return this.holders.has(midi)
  }

  getActiveNotes(): number[] {
    return [...this.holders.keys()]
  }
}
