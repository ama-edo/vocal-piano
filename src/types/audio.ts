export type AudioStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface AudioState {
  status: AudioStatus
  error: string | null
}
