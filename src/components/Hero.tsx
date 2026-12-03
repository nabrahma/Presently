import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export interface HeroLine {
  text: string
  /** The light italic voice, set against the heavy one. */
  light?: boolean
}

interface HeroProps {
  /** The heading's accessible name. The lines are how it is drawn. */
  title: string
  lines: HeroLine[]
  /** Small italic line above the title. */
  eyebrow?: ReactNode
  /** Top-right, above the title: usually a stamp. */
  aside?: ReactNode
  /** Top-right of the block: a jump or a back link. */
  action?: ReactNode
  /** Largest the title may grow, in rem. It shrinks to fit long words. */
  max?: number
  /** Anything that belongs on the black under the title, such as a stat row. */
  children?: ReactNode
  className?: string
}

/** Average advance of a letter, in ems: heavy and tight, or light italic. */
const HEAVY_WIDTH = 0.64
const LIGHT_WIDTH = 0.56

/**
 * A screen's title, set large on the night canvas.
 *
 * Each line is meant to stay one line, so the size is worked out from the
 * widest of them rather than fixed, against the block's own width through
 * container units. A fixed size either wastes a wide screen or breaks a
 * three-word line on a 360px phone.
 *
 * The stamp sits in the top row beside the eyebrow, not beside the title, so
 * the title always has the full width to grow into.
 */
export function Hero({
  title,
  lines,
  eyebrow,
  aside,
  action,
  max = 4.4,
  children,
  className
}: HeroProps) {
  const widest = Math.max(
    4,
    ...lines.map((line) => line.text.length * (line.light ? LIGHT_WIDTH : HEAVY_WIDTH))
  )
  const fit = `min(${max}rem, calc(100cqi / ${widest.toFixed(2)}))`

  return (
    <header className={cn('@container relative pb-7 md:pb-9', className)}>
      {eyebrow || action || aside ? (
        <div className="mb-4 flex min-h-9 items-end justify-between gap-3">
          <div className="min-w-0 truncate pb-1 text-[0.9rem] text-snow-muted italic">{eyebrow}</div>
          <div className="flex shrink-0 items-center gap-3">
            {action}
            {aside}
          </div>
        </div>
      ) : null}

      <h1 aria-label={title} className="display text-snow" style={{ fontSize: fit }}>
        {lines.map((line, index) => (
          <span key={index} className={cn('block', line.light && 'display-light')}>
            {line.text}
            {/* Spaces keep the accessible text whole if the label is ever dropped. */}
            {index < lines.length - 1 ? ' ' : null}
          </span>
        ))}
      </h1>

      {children}
    </header>
  )
}

/**
 * The hand-drawn loop that leads the eye down to a call to action, after the
 * curling arrow in the look this is drawn from.
 */
export function LoopArrow({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 140 190"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M78 6 C 40 18, 34 62, 70 70 C 104 77, 112 42, 86 38 C 58 34, 40 70, 50 104 C 58 132, 82 150, 104 170" />
      <path d="M86 174 L 106 172 L 103 152" />
    </svg>
  )
}
