import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { vocalPitchEngine } from '../../runtime/pianoRuntime'
import { VocalPitchMonitor } from './VocalPitchMonitor'

describe('VocalPitchMonitor', () => {
  beforeEach(() => {
    vocalPitchEngine.stop()
  })

  afterEach(() => {
    vocalPitchEngine.stop()
  })

  it('renders idle state and reports unsupported gracefully when getUserMedia is absent', async () => {
    render(<VocalPitchMonitor />)
    expect(screen.getByTestId('mic-status')).toHaveTextContent('Mic off')
    expect(screen.getByTestId('pitch-idle-message')).toHaveTextContent(/start microphone/i)

    fireEvent.click(screen.getByRole('button', { name: 'Start microphone' }))

    await waitFor(() =>
      expect(screen.getByTestId('mic-status')).toHaveAttribute('data-status', 'unsupported'),
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/not supported/i)
  })
})
