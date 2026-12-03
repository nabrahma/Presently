import { useId, type ReactNode } from 'react'
import { cn } from '../lib/cn'

export type StampTone = 'lime' | 'violet' | 'coral' | 'amber' | 'snow'

const TONE: Record<StampTone, string> = {
  lime: 'bg-lime text-night',
  violet: 'bg-violet text-night',
  coral: 'bg-coral text-night',
  amber: 'bg-amber text-night',
  snow: 'bg-snow text-night'
}

/** The text runs on a circle of this radius in a 100-unit box. */
const RADIUS = 37
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

interface StampProps {
  /** The word that runs around the rim, repeated to fill it. */
  text: string
  /** Drawn inside the inner ring. */
  icon: ReactNode
  tone?: StampTone
  /** Diameter in pixels. */
  size?: number
  className?: string
  /** Turns slowly unless the person prefers reduced motion. */
  spin?: boolean
}

/**
 * A round stamp with its word running around the rim, like a seal pressed
 * onto the page.
 *
 * Purely decorative: it repeats something the screen already says in words.
 * Where one is a control, the button around it carries the name.
 */
export function Stamp({ text, icon, tone = 'lime', size = 104, className, spin = true }: StampProps) {
  // The path is referenced by id, and React's ids carry characters that are
  // awkward inside a URL fragment.
  const pathId = `stamp-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const word = text.toUpperCase()

  // Enough repeats to go round once at a readable size; textLength then
  // spaces them evenly so the seam is invisible.
  const repeats = Math.max(2, Math.round(CIRCUMFERENCE / ((word.length + 3) * 7.2)))
  const ring = Array.from({ length: repeats }, () => `${word} · `).join('')

  return (
    <div
      aria-hidden
      className={cn('relative shrink-0 rounded-full', TONE[tone], className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className={cn('absolute inset-0 h-full w-full', spin && 'stamp-spin')}>
        <defs>
          <path
            id={pathId}
            d={`M 50,50 m -${RADIUS},0 a ${RADIUS},${RADIUS} 0 1,1 ${RADIUS * 2},0 a ${RADIUS},${RADIUS} 0 1,1 -${RADIUS * 2},0`}
          />
        </defs>
        <text fontSize="10" fontWeight="700" fill="currentColor" dominantBaseline="middle">
          <textPath href={`#${pathId}`} textLength={CIRCUMFERENCE - 2} lengthAdjust="spacing">
            {ring}
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-[28%] grid place-items-center rounded-full border-[1.5px] border-current">
        {icon}
      </span>
    </div>
  )
}
