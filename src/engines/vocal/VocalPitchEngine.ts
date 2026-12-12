import type { MicrophoneStatus, PitchDetectionResult, VocalPitchSnapshot } from '../../types/vocal'
import { computeRms, detectPitch, type PitchDetectorOptions } from './pitchDetector'

/** Abstraction over browser microphone + AnalyserNode for testability. */
export interface MicrophoneAudioSource {
  readonly sampleRate: number
  readTimeDomainData(target: Float32Array<ArrayBuffer>): void
  dispose(): void
}

export type MicrophoneSourceFactory = () => Promise<MicrophoneAudioSource>

export type VocalPitchListener = (snapshot: VocalPitchSnapshot) => void

export interface VocalPitchEngineOptions {
  createSource?: MicrophoneSourceFactory
  detectorOptions?: PitchDetectorOptions
  pollIntervalMs?: number
  bufferSize?: number
}

const DEFAULT_POLL_INTERVAL_MS = 50
const DEFAULT_BUFFER_SIZE = 2048

function isPermissionDeniedError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return (
    error.name === 'NotAllowedError' ||
    error.name === 'PermissionDeniedError' ||
    /permission|denied|not allowed/i.test(error.message)
  )
}

function isUnsupportedError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return error.name === 'NotSupportedError' || /not supported|unavailable/i.test(error.message)
}

/** Browser microphone source using getUserMedia + Web Audio AnalyserNode. */
export async function createBrowserMicrophoneSource(): Promise<MicrophoneAudioSource> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function' ||
    typeof AudioContext === 'undefined'
  ) {
    const err = new Error('Microphone input is not supported in this browser.')
    err.name = 'NotSupportedError'
    throw err
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  })

  const context = new AudioContext()
  if (context.state === 'suspended') {
    await context.resume()
  }
  const sourceNode = context.createMediaStreamSource(stream)
  const analyser = context.createAnalyser()
  analyser.fftSize = DEFAULT_BUFFER_SIZE
  sourceNode.connect(analyser)

  return {
    sampleRate: context.sampleRate,
    readTimeDomainData: (target) => {
      analyser.getFloatTimeDomainData(target)
    },
    dispose: () => {
      try {
        sourceNode.disconnect()
      } catch {
        // Ignore disconnect errors on teardown.
      }
      for (const track of stream.getTracks()) {
        track.stop()
      }
      void context.close().catch(() => {
        // Ignore close errors if already closed.
      })
    },
  }
}

/**
 * Framework-independent vocal pitch detection engine (Phase 4.6).
 * Manages microphone permission, periodic time-domain analysis, confidence &
 * silence filtering, and guaranteed microphone resource release on stop.
 */
export class VocalPitchEngine {
  private readonly createSource: MicrophoneSourceFactory
  private readonly detectorOptions: PitchDetectorOptions
  private readonly pollIntervalMs: number
  private readonly buffer: Float32Array<ArrayBuffer>
  private readonly listeners = new Set<VocalPitchListener>()

  private source: MicrophoneAudioSource | null = null
  private timerId: ReturnType<typeof setInterval> | null = null
  private generation = 0

  private status: MicrophoneStatus = 'idle'
  private error: string | null = null
  private result: PitchDetectionResult | null = null
  private rms = 0
  private snapshot: VocalPitchSnapshot

  constructor(options: VocalPitchEngineOptions = {}) {
    this.createSource = options.createSource ?? createBrowserMicrophoneSource
    this.detectorOptions = options.detectorOptions ?? {}
    this.pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS
    this.buffer = new Float32Array(new ArrayBuffer((options.bufferSize ?? DEFAULT_BUFFER_SIZE) * 4))
    this.snapshot = this.buildSnapshot()
  }

  subscribe(listener: VocalPitchListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): VocalPitchSnapshot {
    return this.snapshot
  }

  async start(): Promise<void> {
    if (this.status === 'listening' || this.status === 'requesting') return

    const gen = ++this.generation
    this.status = 'requesting'
    this.error = null
    this.result = null
    this.rms = 0
    this.emit()

    try {
      const source = await this.createSource()
      if (gen !== this.generation) {
        source.dispose()
        return
      }
      this.source = source
      this.status = 'listening'
      this.error = null
      this.sampleOnce()
      this.timerId = globalThis.setInterval(this.sampleOnce, this.pollIntervalMs)
      this.emit()
    } catch (err) {
      if (gen !== this.generation) return
      if (isUnsupportedError(err)) {
        this.status = 'unsupported'
        this.error = err instanceof Error ? err.message : 'Microphone is not supported.'
      } else if (isPermissionDeniedError(err)) {
        this.status = 'denied'
        this.error = 'Microphone permission denied. Allow microphone access to monitor pitch.'
      } else {
        this.status = 'error'
        this.error = err instanceof Error ? err.message : 'Unable to access microphone.'
      }
      this.result = null
      this.rms = 0
      this.emit()
    }
  }

  stop(): void {
    this.generation += 1
    if (this.timerId !== null) {
      globalThis.clearInterval(this.timerId)
      this.timerId = null
    }
    if (this.source) {
      this.source.dispose()
      this.source = null
    }
    this.status = 'idle'
    this.error = null
    this.result = null
    this.rms = 0
    this.emit()
  }

  dispose(): void {
    this.stop()
    this.listeners.clear()
  }

  private readonly sampleOnce = (): void => {
    if (!this.source || this.status !== 'listening') return
    this.source.readTimeDomainData(this.buffer)
    this.rms = computeRms(this.buffer)
    this.result = detectPitch(this.buffer, this.source.sampleRate, this.detectorOptions)
    this.emit()
  }

  private buildSnapshot(): VocalPitchSnapshot {
    return {
      status: this.status,
      error: this.error,
      result: this.result,
      rms: this.rms,
    }
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot()
    for (const listener of this.listeners) {
      listener(this.snapshot)
    }
  }
}
