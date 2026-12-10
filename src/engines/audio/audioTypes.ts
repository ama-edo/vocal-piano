import type { AudioState } from '../../types/audio'

export type { AudioState, AudioStatus } from '../../types/audio'

/**
 * Low-level instrument driver. The Tone.js implementation lives in
 * PianoSampler.ts; tests provide fakes so the engine logic stays testable
 * without a real AudioContext.
 */
export interface SamplerDriver {
  /** Resolves once every sample buffer is decoded. */
  load(): Promise<void>
  triggerAttack(note: string, velocity: number): void
  triggerRelease(note: string): void
  releaseAll(): void
  setVolume(decibels: number): void
  dispose(): void
}

export interface AudioEngineDependencies {
  /** Starts/resumes the AudioContext. Must be invoked from a user gesture. */
  startContext(): Promise<void>
  createSampler(): Promise<SamplerDriver>
}

/** Public contract of the piano audio engine (see Phase 1 brief §5.2). */
export interface PianoAudioEngine {
  initialize(): Promise<void>
  playNote(note: string, velocity?: number): boolean
  releaseNote(note: string): boolean
  releaseAll(): void
  setVolume(volume: number): void
  getState(): AudioState
  dispose(): void
}

export type AudioStateListener = (state: AudioState) => void
