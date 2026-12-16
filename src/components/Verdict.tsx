import { AnimatePresence, motion } from 'motion/react'
import { cn } from '../lib/cn'
import type { Verdict } from '../lib/forecast'
import { Odometer } from './Odometer'

export const VERDICT_LABEL: Record<Verdict, string> = {
  safe: 'Safe to skip',
  last: 'Last skip',
  no: "Don't skip",
  lost: 'Out of reach',
  unknown: 'No data yet'
}

const FILL: Record<Verdict, string> = {
  safe: 'bg-lime text-night',
  last: 'bg-amber text-night',
  no: 'bg-coral text-night',
  lost: 'bg-coral text-night',
  unknown: 'bg-night-high text-snow-muted'
}

/** Up and right when there is room, level on the last skip, down when there is none. */
function Arrow({ verdict }: { verdict: Verdict }) {
  const rotate = { safe: -45, last: 0, no: 45, lost: 45, unknown: 0 }[verdict]
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-[52%]" fill="none">
      <motion.g
        initial={false}
        animate={{ rotate }}
        transition={{ type: 'spring', duration: 0.5, bounce: 0 }}
        style={{ originX: '12px', originY: '12px' }}
      >
        {verdict === 'unknown' ? (
          <path d="M6 12h12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <path
            d="M5 12h13M12.5 6l6 6-6 6"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </motion.g>
    </svg>
  )
}

const PAIR = {
  sm: 'size-8 text-[1rem]',
  md: 'size-10 text-[1.375rem]',
  lg: 'size-14 text-[1.9rem]'
} as const

/**
 * Two signs side by side, after a transit map's route bullets: how many
 * classes can still be missed, and which way that is heading.
 *
 * The figure and the arrow say it; the colour repeats it. The words are what
 * assistive technology reads.
 */
export function VerdictPair({
  verdict,
  room,
  size = 'md',
  className
}: {
  verdict: Verdict
  /** Classes that can still be missed; null when none can. */
  room: number | null
  size?: keyof typeof PAIR
  className?: string
}) {
  const label =
    verdict === 'unknown'
      ? VERDICT_LABEL.unknown
      : `${VERDICT_LABEL[verdict]}, ${room ?? 0} ${room === 1 ? 'class' : 'classes'} can be missed`

  return (
    <span role="img" aria-label={label} className={cn('inline-flex shrink-0 items-center gap-1', className)}>
      <span
        className={cn(
          'figure grid place-items-center rounded-full transition-[background-color,color] duration-300',
          PAIR[size],
          FILL[verdict]
        )}
      >
        {verdict === 'unknown' ? '–' : <Odometer value={String(Math.max(0, room ?? 0))} />}
      </span>
      <span
        className={cn(
          'grid place-items-center rounded-full bg-snow text-night transition-[background-color] duration-300',
          PAIR[size]
        )}
      >
        <Arrow verdict={verdict} />
      </span>
    </span>
  )
}

const CHIP: Record<Verdict, string> = {
  safe: 'bg-lime text-night',
  last: 'bg-amber text-night',
  no: 'bg-coral text-night',
  lost: 'border-[1.5px] border-coral text-coral',
  unknown: 'border-[1.5px] border-night-line text-snow-muted'
}

const CHIP_ON_PAPER: Partial<Record<Verdict, string>> = {
  lost: 'border-[1.5px] border-coral-deep text-coral-deep',
  unknown: 'border-[1.5px] border-line-strong text-ink-muted'
}

/**
 * The answer to "can I skip this one", in words. When a mark changes it, the
 * words swap with a short blur, so the change is seen without travelling far.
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
  return (
    <span
      className={cn(
        'relative inline-flex h-7 shrink-0 items-center overflow-hidden rounded-full px-3 text-[0.75rem] font-semibold whitespace-nowrap',
        'transition-[background-color,color,border-color] duration-200',
        (surface === 'paper' && CHIP_ON_PAPER[verdict]) || CHIP[verdict],
        className
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={verdict}
          initial={{ opacity: 0, y: 6, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -6, filter: 'blur(3px)' }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
        >
          {VERDICT_LABEL[verdict]}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
