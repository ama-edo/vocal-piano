import { describeOctavePosition } from '../../utils/musicFormatting'

export interface SolfegeLabelProps {
  /** Syllable or numeric notation to display ("Do", "1"). */
  text: string
  /** <0 dots below, 0 none, >0 dots above (one dot per octave). */
  octavePosition: number
  /** Maximum dots rendered; larger distances show the max. */
  maxDots?: number
  className?: string
}

function Dots({ count }: { count: number }) {
  return (
    <span className="flex h-1.5 items-center justify-center gap-px" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className="size-1 rounded-full bg-current" />
      ))}
    </span>
  )
}

/**
 * Renders octave notation structurally: dots above for higher octaves and
 * below for lower octaves. No Unicode combining characters are used.
 */
export function SolfegeLabel({ text, octavePosition, maxDots = 3, className = '' }: SolfegeLabelProps) {
  const dots = Math.min(Math.abs(octavePosition), maxDots)
  return (
    <span
      className={`inline-flex flex-col items-center leading-none ${className}`}
      data-testid="solfege-label"
      data-octave-position={octavePosition}
      aria-label={`${text}, ${describeOctavePosition(octavePosition)}`}
    >
      {octavePosition > 0 ? <Dots count={dots} /> : <span className="h-1.5" aria-hidden />}
      <span className="py-0.5">{text}</span>
      {octavePosition < 0 ? <Dots count={dots} /> : <span className="h-1.5" aria-hidden />}
    </span>
  )
}
