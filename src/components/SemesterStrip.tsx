import { useEffect, useRef } from 'react'
import { cn } from '../lib/cn'
import type { Forecast } from '../lib/forecast'
import type { AttendanceRecord } from '../types'

type Cell = 'present' | 'absent' | 'attend' | 'spare' | 'skipped' | 'short'

const CELL: Record<Cell, string> = {
  present: 'bg-lime',
  absent: 'bg-coral',
  /* Still to come and needed. Solid, because it is spoken for. */
  attend: 'bg-snow/85',
  /* Still to come and free to miss: outlined, because nothing is owed. */
  spare: 'border border-dashed border-lime/80',
  /* A free class the what-if has spent. */
  skipped: 'border border-dashed border-coral bg-coral/20',
  /* Needed, but the target is out of reach anyway. */
  short: 'bg-snow/85 ring-1 ring-coral ring-inset'
}

const SIZE = {
  sm: 'size-[7px] gap-[3px]',
  md: 'size-[9px] gap-1',
  lg: 'size-[11px] gap-[5px] md:size-[13px]'
} as const

/**
 * Every class of the semester as one cell: the ones that happened, then the
 * ones still to come, split into the classes that have to be attended and the
 * ones that can be missed.
 *
 * This is the whole product in one line. "How many are left, how many can I
 * miss, where am I now" reads off it without a number, and the numbers beside
 * it only confirm what the shape already says.
 *
 * Cancelled classes and holidays never count, so they never get a cell.
 */
export function SemesterStrip({
  records,
  outlook,
  preview,
  size = 'md',
  limit = 72,
  animateIn = false,
  className
}: {
  records: AttendanceRecord[]
  outlook: Forecast | null
  /** What-if: this many of the remaining classes missed, spent from the end. */
  preview?: number
  size?: keyof typeof SIZE
  /** Most past classes to show; the oldest drop off first. */
  limit?: number
  /** Fill the cells in on mount: for a screen that is about this strip. */
  animateIn?: boolean
  className?: string
}) {
  // Only a cell that is new or changed this render pops. Adding the class to
  // every cell would restart the animation on all of them at once.
  const seen = useRef<Set<string> | null>(null)

  const past: Cell[] = records
    .filter((record) => record.status === 'present' || record.status === 'absent')
    .sort((a, b) =>
      a.recordDate === b.recordDate ? a.sessionIndex - b.sessionIndex : a.recordDate.localeCompare(b.recordDate)
    )
    .slice(-limit)
    .map((record) => record.status as Cell)

  const future: Cell[] = []
  if (outlook) {
    const spare = outlook.canSkip ?? 0
    const attend = outlook.remaining - spare
    const spent = Math.min(spare, preview ?? 0)
    const overspent = Math.max(0, (preview ?? 0) - spare)

    for (let index = 0; index < attend; index += 1) {
      // A what-if past the margin starts eating classes that were needed.
      const eaten = index >= attend - overspent
      future.push(eaten ? 'skipped' : outlook.canSkip === null ? 'short' : 'attend')
    }
    for (let index = 0; index < spare; index += 1) {
      future.push(index >= spare - spent ? 'skipped' : 'spare')
    }
  }

  const attended = past.filter((cell) => cell === 'present').length
  const missed = past.length - attended
  const summary = [
    past.length > 0
      ? `${past.length} ${past.length === 1 ? 'class' : 'classes'} so far: ${attended} attended, ${missed} missed.`
      : 'No classes marked yet.',
    outlook
      ? outlook.canSkip === null
        ? `${outlook.remaining} left, and the target is out of reach even attending them all.`
        : `${outlook.remaining} left: attend at least ${outlook.mustAttend}, ${outlook.canSkip} can be missed.`
      : null
  ]
    .filter(Boolean)
    .join(' ')

  const keys = [
    ...past.map((cell, index) => `p${index}-${cell}`),
    ...future.map((cell, index) => `f${index}-${cell}`)
  ]
  const previous = seen.current
  useEffect(() => {
    seen.current = new Set(keys)
  })

  if (past.length === 0 && future.length === 0) return null

  const [cellSize, gap] = SIZE[size].split(' ')
  const fresh = (key: string) => previous !== null && !previous.has(key)

  return (
    <div role="img" aria-label={summary} className={cn('flex flex-wrap items-center', gap, className)}>
      {past.map((cell, index) => (
        <span
          key={`p${index}-${cell}`}
          className={cn(
            cellSize,
            'shrink-0',
            CELL[cell],
            fresh(`p${index}-${cell}`) && 'strip-cell-pop',
            animateIn && 'strip-cell-in'
          )}
          style={animateIn ? { animationDelay: `${Math.min(index, 60) * 9}ms` } : undefined}
        />
      ))}
      {past.length > 0 && future.length > 0 ? (
        <span aria-hidden className={cn('w-[2px] shrink-0 self-stretch bg-snow/40', size === 'sm' && 'w-px')} />
      ) : null}
      {future.map((cell, index) => (
        <span
          key={`f${index}-${cell}`}
          className={cn(
            cellSize,
            'shrink-0 transition-[background-color,border-color] duration-200',
            CELL[cell],
            fresh(`f${index}-${cell}`) && 'strip-cell-pop',
            animateIn && 'strip-cell-in'
          )}
          style={
            animateIn ? { animationDelay: `${Math.min(past.length + index, 90) * 9}ms` } : undefined
          }
        />
      ))}
    </div>
  )
}

/** The key for the strip, for the one screen that shows it large. */
export function StripLegend({ className }: { className?: string }) {
  const items: [Cell, string][] = [
    ['present', 'Attended'],
    ['absent', 'Missed'],
    ['attend', 'Must attend'],
    ['spare', 'Can skip']
  ]
  return (
    <ul className={cn('flex flex-wrap gap-x-4 gap-y-1.5 text-[0.75rem] font-semibold text-snow-muted', className)}>
      {items.map(([cell, label]) => (
        <li key={cell} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('size-[9px]', CELL[cell])} />
          {label}
        </li>
      ))}
    </ul>
  )
}
