import { degreeToMidi, resolveKey } from '../music/key'
import type { MusicKeyConfig, ResolvedKey } from '../../types/music'
import type { SongNote, TimeSignature } from '../../types/song'

export interface NotationParseError {
  message: string
  token: string
  /** 0-based character offset in the input string. */
  index: number
  /** 1-based measure number where the issue occurred. */
  measure: number
}

export interface NotationParseOptions {
  /** Music key configuration (used to resolve degrees 1–7 into MIDI pitches). */
  keyConfig: MusicKeyConfig
  /** Optional octave offset for the voice part (e.g. -1 for Bass/Tenor). */
  partOctaveOffset?: number
  /** Optional time signature used to warn about measure beat-count mismatches. */
  timeSignature?: TimeSignature
}

export interface NotationParseResult {
  valid: boolean
  notes: SongNote[]
  errors: NotationParseError[]
  warnings: NotationParseError[]
  measureCount: number
  totalBeats: number
}

interface RawToken {
  value: string
  index: number
}

interface ParsedAtom {
  isRest: boolean
  degree?: number
  alteration?: number
  octaveOffset?: number
  /** Explicit duration multiplier relative to the slot duration (default 1). */
  durationMultiplier: number
  hasExplicitDuration: boolean
}

const EPSILON = 1e-6

/** Eliminates cumulative IEEE-754 drift (e.g. 6 + 1/3 + 1/3 + 1/3 -> 7). */
function roundBeat(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000
}
const DURATION_PATTERN = /^(?:([:*])(\d+(?:\.\d+)?)|\/(\d+(?:\.\d+)?))$/
const NOTE_TOKEN_PATTERN =
  /^([#b])?([1-7])([#b])?(['^]+|[,_]+)?((?:[:*]\d+(?:\.\d+)?|\/\d+(?:\.\d+)?))?$/
const REST_TOKEN_PATTERN = /^0((?:[:*]\d+(?:\.\d+)?|\/\d+(?:\.\d+)?))?$/

/** Splits notation text into barlines, brackets, dashes, and note/rest tokens. */
function tokenize(input: string): RawToken[] {
  const tokens: RawToken[] = []
  let i = 0
  while (i < input.length) {
    const ch = input[i]
    if (/\s/.test(ch)) {
      i += 1
      continue
    }
    if (ch === '|') {
      const start = i
      if (input[i + 1] === '|') {
        tokens.push({ value: '||', index: start })
        i += 2
      } else {
        tokens.push({ value: '|', index: start })
        i += 1
      }
      continue
    }
    if (ch === '[' || ch === ']') {
      tokens.push({ value: ch, index: i })
      i += 1
      continue
    }
    const start = i
    while (i < input.length && !/[\s|[\]]/.test(input[i])) {
      i += 1
    }
    tokens.push({ value: input.slice(start, i), index: start })
  }
  return tokens
}

function parseDurationModifier(modifier: string | undefined): number | null {
  if (!modifier) return 1
  const match = DURATION_PATTERN.exec(modifier)
  if (!match) return null
  const [, op, factorStr, divisorStr] = match
  if (op) {
    const factor = Number(factorStr)
    return Number.isFinite(factor) && factor > 0 ? factor : null
  }
  const divisor = Number(divisorStr)
  return Number.isFinite(divisor) && divisor > 0 ? 1 / divisor : null
}

function parseAtom(token: string): ParsedAtom | string {
  const restMatch = REST_TOKEN_PATTERN.exec(token)
  if (restMatch) {
    const duration = parseDurationModifier(restMatch[1])
    if (duration === null) return `Invalid rest duration in "${token}".`
    return {
      isRest: true,
      durationMultiplier: duration,
      hasExplicitDuration: Boolean(restMatch[1]),
    }
  }

  const noteMatch = NOTE_TOKEN_PATTERN.exec(token)
  if (!noteMatch) {
    return `Invalid notation token "${token}". Expected 1–7, 0 (rest), "-", "|", or "[...]".`
  }

  const [, leadAcc, degreeStr, trailAcc, octaveMarks, durationMod] = noteMatch
  if (leadAcc && trailAcc) {
    return `Conflicting accidentals in "${token}". Use either leading or trailing #/b.`
  }

  const acc = leadAcc || trailAcc || ''
  const alteration = acc === '#' ? 1 : acc === 'b' ? -1 : 0

  let octaveOffset = 0
  if (octaveMarks) {
    const isUp = octaveMarks[0] === "'" || octaveMarks[0] === '^'
    octaveOffset = isUp ? octaveMarks.length : -octaveMarks.length
  }

  const duration = parseDurationModifier(durationMod)
  if (duration === null) return `Invalid note duration in "${token}".`

  return {
    isRest: false,
    degree: Number(degreeStr),
    alteration,
    octaveOffset,
    durationMultiplier: duration,
    hasExplicitDuration: Boolean(durationMod),
  }
}

function buildNoteFromAtom(
  atom: ParsedAtom,
  id: string,
  startBeat: number,
  durationBeats: number,
  resolvedKey: ResolvedKey,
  partOctaveOffset: number,
): SongNote | string {
  if (atom.isRest) {
    return { id, startBeat, durationBeats, isRest: true }
  }
  const totalOctaveOffset = (atom.octaveOffset ?? 0) + partOctaveOffset
  try {
    const midi = degreeToMidi(atom.degree!, resolvedKey, {
      alteration: atom.alteration ?? 0,
      octaveOffset: totalOctaveOffset,
    })
    return {
      id,
      startBeat,
      durationBeats,
      isRest: false,
      midi,
      degree: atom.degree,
      alteration: atom.alteration,
      octaveOffset: totalOctaveOffset,
    }
  } catch (error) {
    return error instanceof Error ? error.message : `Unable to convert "${atom.degree}" to MIDI.`
  }
}

/**
 * Parses choir number notation (Jianpu / notasi angka) into structured
 * beat-based `SongNote[]` using the Phase 2 Music Theory Engine for all
 * pitch conversions.
 */
export function parseNumberNotation(
  input: string,
  options: NotationParseOptions,
): NotationParseResult {
  const resolvedKey = resolveKey(options.keyConfig)
  const partOctaveOffset = options.partOctaveOffset ?? 0
  const timeSignature = options.timeSignature

  const tokens = tokenize(input)
  const notes: SongNote[] = []
  const errors: NotationParseError[] = []
  const warnings: NotationParseError[] = []

  let currentBeat = 0
  let measure = 1
  let measureBeats = 0
  let noteCounter = 0

  const checkMeasureBeats = (barToken: RawToken) => {
    if (
      timeSignature &&
      measureBeats > EPSILON &&
      Math.abs(measureBeats - timeSignature.beatsPerMeasure) > EPSILON
    ) {
      warnings.push({
        message: `Measure ${measure} has ${Number(measureBeats.toFixed(2))} beats (expected ${timeSignature.beatsPerMeasure}).`,
        token: barToken.value,
        index: barToken.index,
        measure,
      })
    }
  }

  let idx = 0
  while (idx < tokens.length) {
    const token = tokens[idx]

    if (token.value === '|' || token.value === '||') {
      checkMeasureBeats(token)
      if (measureBeats > EPSILON) {
        measure += 1
        measureBeats = 0
      }
      idx += 1
      continue
    }

    if (token.value === ']') {
      errors.push({
        message: 'Unexpected closing bracket "]".',
        token: token.value,
        index: token.index,
        measure,
      })
      idx += 1
      continue
    }

    if (token.value === '[') {
      // Collect group tokens until matching "]"
      const openToken = token
      idx += 1
      const group: RawToken[] = []
      let closed = false

      while (idx < tokens.length) {
        const inner = tokens[idx]
        if (inner.value === ']') {
          closed = true
          idx += 1
          break
        }
        if (inner.value === '[' || inner.value === '|' || inner.value === '||') {
          errors.push({
            message: `Unexpected "${inner.value}" inside subdivision bracket "[...]".`,
            token: inner.value,
            index: inner.index,
            measure,
          })
          idx += 1
          continue
        }
        group.push(inner)
        idx += 1
      }

      if (!closed) {
        errors.push({
          message: 'Unclosed subdivision bracket "[".',
          token: openToken.value,
          index: openToken.index,
          measure,
        })
        break
      }

      if (group.length === 0) {
        errors.push({
          message: 'Empty subdivision bracket "[]".',
          token: '[]',
          index: openToken.index,
          measure,
        })
        continue
      }

      const slotBeats = 1 / group.length
      const groupStartBeat = currentBeat
      const groupStartMeasureBeats = measureBeats
      let usedSlots = 0

      for (const item of group) {
        if (item.value === '-') {
          const prev = notes.at(-1)
          if (!prev) {
            errors.push({
              message: 'Extension dash "-" must follow a note or rest.',
              token: item.value,
              index: item.index,
              measure,
            })
          } else {
            usedSlots += 1
            const nextBeat = roundBeat(groupStartBeat + usedSlots * slotBeats)
            prev.durationBeats = roundBeat(nextBeat - prev.startBeat)
            currentBeat = nextBeat
            measureBeats = roundBeat(groupStartMeasureBeats + usedSlots * slotBeats)
          }
          continue
        }

        const parsed = parseAtom(item.value)
        if (typeof parsed === 'string') {
          errors.push({ message: parsed, token: item.value, index: item.index, measure })
          continue
        }

        const nextSlotBeat = roundBeat(groupStartBeat + (usedSlots + 1) * slotBeats)
        const duration = parsed.hasExplicitDuration
          ? roundBeat(parsed.durationMultiplier)
          : roundBeat(nextSlotBeat - currentBeat)
        noteCounter += 1
        const built = buildNoteFromAtom(
          parsed,
          `note-${noteCounter}`,
          currentBeat,
          duration,
          resolvedKey,
          partOctaveOffset,
        )
        if (typeof built === 'string') {
          errors.push({ message: built, token: item.value, index: item.index, measure })
          continue
        }
        notes.push(built)
        if (parsed.hasExplicitDuration) {
          currentBeat = roundBeat(currentBeat + duration)
          measureBeats = roundBeat(measureBeats + duration)
        } else {
          usedSlots += 1
          currentBeat = nextSlotBeat
          measureBeats = roundBeat(groupStartMeasureBeats + usedSlots * slotBeats)
        }
      }
      continue
    }

    if (token.value === '-') {
      const prev = notes.at(-1)
      if (!prev) {
        errors.push({
          message: 'Extension dash "-" must follow a note or rest.',
          token: token.value,
          index: token.index,
          measure,
        })
      } else {
        prev.durationBeats = roundBeat(prev.durationBeats + 1)
        currentBeat = roundBeat(currentBeat + 1)
        measureBeats = roundBeat(measureBeats + 1)
      }
      idx += 1
      continue
    }

    const parsed = parseAtom(token.value)
    if (typeof parsed === 'string') {
      errors.push({ message: parsed, token: token.value, index: token.index, measure })
      idx += 1
      continue
    }

    const duration = parsed.durationMultiplier
    noteCounter += 1
    const built = buildNoteFromAtom(
      parsed,
      `note-${noteCounter}`,
      currentBeat,
      duration,
      resolvedKey,
      partOctaveOffset,
    )
    if (typeof built === 'string') {
      errors.push({ message: built, token: token.value, index: token.index, measure })
      idx += 1
      continue
    }

    notes.push(built)
    currentBeat = roundBeat(currentBeat + duration)
    measureBeats = roundBeat(measureBeats + duration)
    idx += 1
  }

  const totalMeasures =
    notes.length === 0
      ? 0
      : timeSignature
        ? Math.ceil(currentBeat / timeSignature.beatsPerMeasure)
        : measureBeats > EPSILON
          ? measure
          : Math.max(measure - 1, 0)

  return {
    valid: errors.length === 0,
    notes,
    errors,
    warnings,
    measureCount: totalMeasures,
    totalBeats: currentBeat,
  }
}

/** Quick validation helper for form feedback. */
export function validateNumberNotation(
  input: string,
  options: NotationParseOptions,
): { valid: boolean; errors: NotationParseError[]; warnings: NotationParseError[] } {
  const { valid, errors, warnings } = parseNumberNotation(input, options)
  return { valid, errors, warnings }
}
