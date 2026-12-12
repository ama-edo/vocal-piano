import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { PitchDetectionResult } from '../../types/vocal'
import { VocalPitchFeedback } from './VocalPitchFeedback'

const IN_TUNE_A4: PitchDetectionResult = {
  frequency: 440,
  midi: 69,
  noteName: 'A4',
  cents: 0,
  confidence: 0.96,
  detectedAt: 1000,
}

const FLAT_A4: PitchDetectionResult = {
  frequency: 432.44, // -30 cents
  midi: 69,
  noteName: 'A4',
  cents: -30,
  confidence: 0.94,
  detectedAt: 1000,
}

const UNRELIABLE: PitchDetectionResult = {
  frequency: 448,
  midi: 69,
  noteName: 'A4',
  cents: 31,
  confidence: 0.45,
  detectedAt: 1000,
}

describe('VocalPitchFeedback', () => {
  it('displays In tune, Flat, and Low confidence statuses accurately', () => {
    const { rerender } = render(<VocalPitchFeedback targetMidi={69} detected={IN_TUNE_A4} />)
    expect(screen.getByTestId('pitch-feedback-status')).toHaveTextContent('In tune')
    expect(screen.getByTestId('pitch-feedback-cents')).toHaveTextContent('0¢')

    rerender(<VocalPitchFeedback targetMidi={69} detected={FLAT_A4} />)
    expect(screen.getByTestId('pitch-feedback-status')).toHaveTextContent('Flat ↓')
    expect(screen.getByTestId('pitch-feedback-cents')).toHaveTextContent('-30¢')

    rerender(<VocalPitchFeedback targetMidi={69} detected={UNRELIABLE} />)
    expect(screen.getByTestId('pitch-feedback-status')).toHaveTextContent('Low confidence')
    expect(screen.getByTestId('pitch-feedback-status')).toHaveAttribute('data-unreliable', 'true')
  })

  it('invokes callbacks for target change, tolerance change, and play target', () => {
    const onTargetChange = vi.fn()
    const onToleranceChange = vi.fn()
    const onPlayTarget = vi.fn()

    render(
      <VocalPitchFeedback
        targetMidi={69}
        detected={null}
        onTargetChange={onTargetChange}
        onToleranceChange={onToleranceChange}
        onPlayTarget={onPlayTarget}
      />,
    )

    fireEvent.change(screen.getByLabelText('Target note'), { target: { value: '60' } })
    expect(onTargetChange).toHaveBeenCalledWith(60)

    fireEvent.change(screen.getByLabelText('Pitch tolerance'), { target: { value: '10' } })
    expect(onToleranceChange).toHaveBeenCalledWith(10)

    fireEvent.click(screen.getByRole('button', { name: /play target note/i }))
    expect(onPlayTarget).toHaveBeenCalledWith(69)
  })
})
