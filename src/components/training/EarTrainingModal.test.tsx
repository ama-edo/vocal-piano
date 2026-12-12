import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { audioEngine, pianoController } from '../../runtime/pianoRuntime'
import { useEarTrainingStore } from '../../stores/useEarTrainingStore'
import { EarTrainingModal } from './EarTrainingModal'

describe('EarTrainingModal', () => {
  beforeEach(() => {
    localStorage.clear()
    useEarTrainingStore.getState().resetStats()
  })

  afterEach(() => {
    pianoController.releaseAll()
    audioEngine.dispose()
  })

  it('answers interval and chord questions with immediate feedback and updates stats', () => {
    render(<EarTrainingModal />)

    expect(screen.getByTestId('interval-training')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /perfect 5th/i }))
    expect(screen.getByTestId('interval-feedback')).toBeInTheDocument()
    expect(screen.getByTestId('interval-score')).toHaveTextContent('/1')

    // Switch to Chord Training tab
    fireEvent.click(screen.getByRole('radio', { name: 'Chord Training' }))
    expect(screen.getByTestId('chord-training')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Major' }))
    expect(screen.getByTestId('chord-feedback')).toBeInTheDocument()
    expect(screen.getByTestId('chord-score')).toHaveTextContent('/1')

    // Reset stats clears both
    fireEvent.click(screen.getByRole('button', { name: /reset stats/i }))
    expect(screen.getByTestId('chord-score')).toHaveTextContent('0/0')
  })
})
