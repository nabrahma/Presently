import { AnimatePresence, motion } from 'motion/react'
import { cn } from '../lib/cn'
import type { Verdict } from '../lib/forecast'
import { Check, Minus, TriangleAlert, X } from './Icons'

export const VERDICT_LABEL: Record<Verdict, string> = {
  safe: 'Safe to skip',
  last: 'Last skip',
  no: "Don't skip",
  lost: 'Out of reach',
  unknown: 'No data yet'
}

const STYLE: Record<Verdict, string> = {
  safe: 'bg-lime text-night',
  last: 'bg-amber text-night',
  no: 'bg-coral text-night',
  lost: 'border-2 border-coral text-coral',
  unknown: 'border-2 border-night-line text-snow-muted'
}

/** Same chip on the cream check-in card, where the outlined ones need ink. */
const STYLE_ON_PAPER: Partial<Record<Verdict, string>> = {
  lost: 'border-2 border-coral-deep text-coral-deep',
  unknown: 'border-2 border-line-strong text-ink-muted'
}

const ICON = { safe: Check, last: TriangleAlert, no: X, lost: X, unknown: Minus }

/**
 * The answer to "can I skip this one". The colour is never the only signal:
 * each verdict has its own glyph and its own words.
 *
 * When a mark changes the answer, the words swap with a short blur, so the
 * change is seen without anything moving far.
 */
export function VerdictChip({
  verdict,
  surface = 'night',
  className
}: {
  verdict: Verdict
  surface?: 'night' | 'paper'
  className?: string
}) {
  const Icon = ICON[verdict]

  return (
    <span
      className={cn(
        'relative inline-flex h-7 shrink-0 items-center overflow-hidden px-2.5 text-[0.74rem] font-bold whitespace-nowrap',
        'transition-[background-color,color,border-color] duration-200',
        (surface === 'paper' && STYLE_ON_PAPER[verdict]) || STYLE[verdict],
        className
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={verdict}
          className="flex items-center gap-1.5"
          initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -6, filter: 'blur(3px)' }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        >
          <Icon size={12} />
          {VERDICT_LABEL[verdict]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
