import { motion } from 'motion/react'
import { cn } from '../lib/cn'
import type { SafetyZone } from '../lib/attendanceMath'
import type { StampTone } from './Stamp'

const FILL: Record<SafetyZone, string> = {
  neutral: 'bg-ink-faint',
  safe: 'bg-lime',
  caution: 'bg-amber',
  danger: 'bg-coral'
}

/** The stamp colour that speaks for a zone. */
export const ZONE_STAMP: Record<SafetyZone, StampTone> = {
  neutral: 'violet',
  safe: 'lime',
  caution: 'amber',
  danger: 'coral'
}

/**
 * Attendance as a bar, with the target marked on it as a tick, so how far
 * above or below the line a subject sits is visible at a glance.
 */
export function Meter({
  percentage,
  target,
  zone,
  surface = 'paper'
}: {
  percentage: number | null
  target: number
  zone: SafetyZone
  surface?: 'paper' | 'night'
}) {
  const filled = Math.max(0, Math.min(100, percentage ?? 0))

  return (
    <div className={cn('relative h-1.5 w-full rounded-full', surface === 'night' ? 'bg-night-line' : 'bg-mist')}>
      <motion.div
        className={cn('h-full rounded-full', FILL[zone])}
        initial={false}
        animate={{ width: `${filled}%` }}
        transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
      />
      <span
        aria-hidden
        className={cn(
          'absolute -top-1.5 h-[18px] w-[2px] rounded-full',
          surface === 'night' ? 'bg-snow' : 'bg-ink'
        )}
        style={{ left: `calc(${Math.min(100, Math.max(0, target))}% - 1px)` }}
      />
    </div>
  )
}
