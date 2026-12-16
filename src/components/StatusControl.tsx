import { useState } from 'react'
import { Check, X, Ban, Sun } from './Icons'
import { motion } from 'motion/react'
import { cn } from '../lib/cn'
import { ATTENDANCE_STATUSES, STATUS_LABELS, type AttendanceStatus } from '../types'

const ICONS = { present: Check, absent: X, cancelled: Ban, holiday: Sun }

const FILL: Record<AttendanceStatus, string> = {
  present: 'bg-lime',
  absent: 'bg-coral',
  cancelled: 'bg-ink',
  holiday: 'bg-violet'
}

const TEXT_ON_FILL: Record<AttendanceStatus, string> = {
  present: 'text-night',
  absent: 'text-night',
  cancelled: 'text-snow',
  holiday: 'text-night'
}

interface StatusControlProps {
  value?: AttendanceStatus
  onChange: (status: AttendanceStatus) => void
  daily?: boolean
  label: string
  /** Distinguishes the sliding indicator between simultaneously mounted controls. */
  layoutId?: string
}

/**
 * Four exclusive states, one tap each.
 *
 * The selected option is the only filled one, and each state has its own
 * fill so a day reads at a glance. Every button keeps its full-word
 * accessible name, and the fill is never the only signal: the selected
 * option is also the only one that is solid, so it still reads in greyscale.
 */
export function StatusControl({ value, onChange, daily = false, label, layoutId }: StatusControlProps) {
  const [burst, setBurst] = useState<{ status: AttendanceStatus; sequence: number }>()
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('@container relative flex w-full', daily ? 'gap-2' : 'border-2 border-ink p-[3px]')}
    >
      {ATTENDANCE_STATUSES.map((status) => {
        const Icon = ICONS[status]
        const selected = value === status
        return (
          <button
            key={status}
            type="button"
            aria-pressed={selected}
            aria-label={STATUS_LABELS[status]}
            title={STATUS_LABELS[status]}
            onClick={() => {
              if (value !== status && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
                setBurst((last) => ({ status, sequence: (last?.sequence ?? 0) + 1 }))
              onChange(status)
            }}
            className={cn(
              'relative text-[0.78rem] font-bold transition-colors duration-150',
              'min-w-0 flex-1 h-11 text-[clamp(0.68rem,3.8cqi,0.86rem)]',
              daily && 'text-[clamp(0.65rem,3.8cqi,0.89rem)] keycap h-12 hover:bg-mist @md:h-11',
              selected ? TEXT_ON_FILL[status] : 'text-ink-muted hover:text-ink',
              daily && !selected && 'text-ink'
            )}
          >
            {selected ? (
              <motion.span
                layoutId={layoutId ? `${layoutId}-status` : undefined}
                className={cn('absolute inset-0', FILL[status])}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              />
            ) : null}
            {burst?.status === status && (
              <svg
                key={burst.sequence}
                className="mark-burst"
                viewBox="0 0 60 32"
                shapeRendering="crispEdges"
                aria-hidden
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) setBurst(undefined)
                }}
              >
                <g fill="currentColor">
                  <path d="M29 1h2v5h-2zM8 9h4v2H8zM48 9h4v2h-4z" />
                  <path d="M17 2h2v2h2v2h-4zM39 4h2V2h2v4h-4z" />
                </g>
                <path fill="#6349d6" d="M13 1h2v2h-2zM45 1h2v2h-2zM24 6h2v2h-2zM35 6h2v2h-2z" />
              </svg>
            )}
            <span
              className={cn(
                'relative z-10',
                daily && 'flex flex-col items-center justify-center gap-0.5 @md:flex-row @md:gap-1.5'
              )}
            >
              {daily && <Icon size={15} />}
              {STATUS_LABELS[status]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
