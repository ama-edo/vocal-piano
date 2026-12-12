import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SolfegeLabel } from './SolfegeLabel'

describe('SolfegeLabel', () => {
  it('renders no dots for the normal octave', () => {
    render(<SolfegeLabel text="Do" octavePosition={0} />)
    const label = screen.getByTestId('solfege-label')
    expect(label).toHaveAttribute('data-octave-position', '0')
    expect(label).toHaveAttribute('aria-label', 'Do, normal octave')
    expect(label.querySelectorAll('.rounded-full')).toHaveLength(0)
  })

  it('renders dots above for higher octaves', () => {
    render(<SolfegeLabel text="Mi" octavePosition={2} />)
    const label = screen.getByTestId('solfege-label')
    expect(label).toHaveAttribute('aria-label', 'Mi, 2 octaves above')
    expect(label.firstElementChild?.querySelectorAll('.rounded-full')).toHaveLength(2)
    expect(label.lastElementChild?.querySelectorAll('.rounded-full')).toHaveLength(0)
  })

  it('renders dots below for lower octaves and caps at maxDots', () => {
    render(<SolfegeLabel text="Re" octavePosition={-4} maxDots={3} />)
    const label = screen.getByTestId('solfege-label')
    expect(label).toHaveAttribute('aria-label', 'Re, 4 octaves below')
    expect(label.firstElementChild?.querySelectorAll('.rounded-full')).toHaveLength(0)
    expect(label.lastElementChild?.querySelectorAll('.rounded-full')).toHaveLength(3)
  })
})
