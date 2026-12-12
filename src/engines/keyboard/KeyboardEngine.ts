import type { InputSourceId } from '../../types/piano'
import type { KeyboardMapping } from './keyboardMapping'

export interface KeyboardEngineOptions {
  mapping: KeyboardMapping
  onNoteOn(midi: number, source: InputSourceId): void
  onNoteOff(midi: number, source: InputSourceId): void
  /** Event target; defaults to `window`. */
  target?: Window
}

const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  'date',
  'datetime-local',
  'month',
  'time',
  'week',
])

/** True when the event originates from a field where the user types text. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true
  if (target instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(target.type)
  return false
}

export function keyboardSourceId(code: string): InputSourceId {
  return `keyboard:${code}`
}

/**
 * Translates physical computer-keyboard input into note on/off calls.
 *
 * - keydown → note on, keyup → note off.
 * - Auto-repeat and already-held keys are ignored (no duplicate triggers).
 * - Several keys can be held at once (each key is its own input source).
 * - Window blur / tab hide releases every held key (no stuck notes).
 */
export class KeyboardEngine {
  private readonly options: KeyboardEngineOptions
  private mapping: KeyboardMapping
  private enabled = true
  private readonly heldKeys = new Map<string, number>()
  private attachedTarget: Window | null = null

  constructor(options: KeyboardEngineOptions) {
    this.options = options
    this.mapping = options.mapping
  }

  /** Replaces the active key mapping, releasing held keys first to prevent stuck notes. */
  setMapping(mapping: KeyboardMapping): void {
    this.releaseAll()
    this.mapping = mapping
  }

  /** Enables or pauses key listening (e.g. paused while capturing a key binding). */
  setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return
    this.enabled = enabled
    if (!enabled) this.releaseAll()
  }

  attach(): void {
    if (this.attachedTarget) return
    const target = this.options.target ?? window
    target.addEventListener('keydown', this.handleKeyDown)
    target.addEventListener('keyup', this.handleKeyUp)
    target.addEventListener('blur', this.releaseAll)
    target.document.addEventListener('visibilitychange', this.handleVisibilityChange)
    this.attachedTarget = target
  }

  detach(): void {
    const target = this.attachedTarget
    if (!target) return
    target.removeEventListener('keydown', this.handleKeyDown)
    target.removeEventListener('keyup', this.handleKeyUp)
    target.removeEventListener('blur', this.releaseAll)
    target.document.removeEventListener('visibilitychange', this.handleVisibilityChange)
    this.attachedTarget = null
    this.releaseAll()
  }

  getHeldKeys(): string[] {
    return [...this.heldKeys.keys()]
  }

  readonly releaseAll = (): void => {
    const held = [...this.heldKeys]
    this.heldKeys.clear()
    for (const [code, midi] of held) {
      this.options.onNoteOff(midi, keyboardSourceId(code))
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const midi = this.mapping[event.code]
    if (midi === undefined) return
    if (isEditableTarget(event.target)) return

    event.preventDefault()
    if (event.repeat || this.heldKeys.has(event.code)) return

    this.heldKeys.set(event.code, midi)
    this.options.onNoteOn(midi, keyboardSourceId(event.code))
  }

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    // Not filtered by target: a key pressed on the piano must always release.
    const midi = this.heldKeys.get(event.code)
    if (midi === undefined) return
    this.heldKeys.delete(event.code)
    this.options.onNoteOff(midi, keyboardSourceId(event.code))
  }

  private readonly handleVisibilityChange = (): void => {
    if (this.attachedTarget?.document.visibilityState === 'hidden') this.releaseAll()
  }
}
