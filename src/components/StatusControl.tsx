import { cn } from '../lib/cn'
import { ATTENDANCE_STATUSES, STATUS_LABELS, type AttendanceStatus } from '../types'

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
  /** The roomier version for the daily check-in. */
  daily?: boolean
  label: string
  /** Kept for callers; the fill no longer slides between options. */
  layoutId?: string
}

/**
 * Four exclusive states, one tap each, as a segmented pill.
 *
 * The selected option is the only filled one, and each state has its own
 * fill, so a day reads at a glance. Every option keeps its full word, and the
 * fill is never the only signal: the selected option is also the only solid
 * one, so it still reads in greyscale. The state changes on the tap; the
 * light-up is only how it is shown.
 */
export function StatusControl({ value, onChange, daily = false, label }: StatusControlProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('@container relative flex w-full rounded-full bg-mist p-1', daily ? 'h-12' : 'h-11')}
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
              'relative min-w-0 flex-1 rounded-full font-semibold transition-[color] duration-150',
              'text-[clamp(0.7rem,3.6cqi,0.88rem)]',
              selected ? TEXT_ON_FILL[status] : 'text-ink-muted hover:text-ink'
            )}
          >
            {/* The choice lights up as a panel of dots that merge into a
                solid fill, and its label turns to pixels: selection is the
                one place the interface speaks in them. */}
            {selected ? <span key={status} aria-hidden className={cn('led-fill absolute inset-0 rounded-full', FILL[status])} /> : null}
            <span className={cn('relative z-10', selected && 'pixel-label')}>{STATUS_LABELS[status]}</span>
          </button>
        )
      })}
    </div>
  )
}
