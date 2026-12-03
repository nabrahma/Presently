import { motion } from 'motion/react'
import { cn } from '../lib/cn'
import { ATTENDANCE_STATUSES, STATUS_LABELS, STATUS_SHORT, type AttendanceStatus } from '../types'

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
  /** Initials instead of words, for dense list rows. */
  compact?: boolean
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
export function StatusControl({
  value,
  onChange,
  compact = false,
  label,
  layoutId
}: StatusControlProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'relative flex rounded-full border-[1.5px] border-line p-[3px]',
        compact ? 'shrink-0 gap-0.5' : 'w-full'
      )}
    >
      {ATTENDANCE_STATUSES.map((status) => {
        const selected = value === status
        return (
          <button
            key={status}
            type="button"
            aria-pressed={selected}
            aria-label={STATUS_LABELS[status]}
            title={STATUS_LABELS[status]}
            onClick={() => onChange(status)}
            className={cn(
              'relative rounded-full text-[0.78rem] font-bold transition-colors duration-150',
              compact ? 'h-9 w-9' : 'h-11 flex-1 px-2 text-[0.84rem] font-semibold',
              selected ? TEXT_ON_FILL[status] : 'text-ink-faint hover:text-ink'
            )}
          >
            {selected ? (
              <motion.span
                layoutId={layoutId ? `${layoutId}-status` : undefined}
                className={cn('absolute inset-0 rounded-full', FILL[status])}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              />
            ) : null}
            <span className="relative z-10">
              {compact ? STATUS_SHORT[status] : STATUS_LABELS[status]}
            </span>
          </button>
        )
      })}
    </div>
  )
}
