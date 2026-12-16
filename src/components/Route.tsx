import { cn } from '../lib/cn'
import type { Forecast } from '../lib/forecast'
import { inkOn, routeLabel } from '../lib/route'
import type { AttendanceRecord, Subject } from '../types'

const BULLET = {
  sm: 'size-7 text-[0.6875rem]',
  md: 'size-9 text-[0.8125rem]',
  lg: 'size-12 text-[1rem]',
  xl: 'size-16 text-[1.375rem]'
} as const

/**
 * A subject's route bullet: its letters in a circle of its colour, as a
 * subway line is known by its round sign. Decorative; the name is always
 * written beside it.
 */
export function RouteBullet({
  subject,
  size = 'md',
  className
}: {
  subject: Pick<Subject, 'code' | 'name' | 'color'>
  size?: keyof typeof BULLET
  className?: string
}) {
  const label = routeLabel(subject)
  return (
    <span
      aria-hidden
      className={cn(
        'figure grid shrink-0 place-items-center rounded-full leading-none tracking-[0.01em]',
        BULLET[size],
        label.length > 2 && 'tracking-[-0.03em]',
        className
      )}
      style={{ backgroundColor: subject.color, color: inkOn(subject.color) }}
    >
      {label}
    </span>
  )
}

/**
 * The semester as a route, from its first class to its last.
 *
 * Behind the station for today, the line is the subject's colour, with a coral
 * stop at every missed class. Ahead of it, the line splits into the classes
 * that have to be attended, drawn solid, and the ones that can be missed,
 * drawn dashed in lime. The proportions are the counts, so the shape answers
 * "how far through, how much room" before any number is read.
 *
 * Cancelled classes and holidays never count, so they are not on the line.
 */
export function RouteLine({
  records,
  outlook,
  color,
  preview = 0,
  size = 'md',
  draw = false,
  delay = 0,
  className
}: {
  records: AttendanceRecord[]
  outlook: Forecast | null
  color: string
  /** What-if: this many of the remaining classes missed, spent from the end. */
  preview?: number
  size?: 'sm' | 'md' | 'lg'
  /** Draw the line in on mount, for the first time a screen shows it. */
  draw?: boolean
  delay?: number
  className?: string
}) {
  const past = records
    .filter((record) => record.status === 'present' || record.status === 'absent')
    .sort((a, b) =>
      a.recordDate === b.recordDate ? a.sessionIndex - b.sessionIndex : a.recordDate.localeCompare(b.recordDate)
    )
  const missedAt = past.flatMap((record, index) => (record.status === 'absent' ? [index] : []))

  const remaining = outlook?.remaining ?? 0
  const spare = outlook?.canSkip ?? 0
  const spent = Math.min(spare, preview)
  const overspent = Math.max(0, Math.min(remaining - spare, preview - spare))
  const must = remaining - spare - overspent
  const free = spare - spent
  const lost = spent + overspent

  const total = past.length + remaining
  if (total === 0) return null

  const pct = (count: number) => `${(count / total) * 100}%`
  const attended = past.length - missedAt.length
  const summary = [
    past.length > 0
      ? `${past.length} ${past.length === 1 ? 'class' : 'classes'} so far: ${attended} attended, ${missedAt.length} missed.`
      : 'No classes marked yet.',
    outlook
      ? outlook.canSkip === null
        ? `${remaining} left, and the target is out of reach even attending them all.`
        : `${remaining} left: attend at least ${outlook.mustAttend}, ${outlook.canSkip} can be missed.`
      : null
  ]
    .filter(Boolean)
    .join(' ')

  const track = size === 'lg' ? 'h-2' : size === 'sm' ? 'h-1' : 'h-1.5'
  const future = size === 'lg' ? 'h-[5px]' : size === 'sm' ? 'h-[3px]' : 'h-1'
  const stop = size === 'lg' ? 'size-3' : size === 'sm' ? 'size-[7px]' : 'size-2'
  const station = size === 'lg' ? 'size-6 border-[5px]' : size === 'sm' ? 'size-3.5 border-[3px]' : 'size-[18px] border-4'
  const height = size === 'lg' ? 'h-7' : size === 'sm' ? 'h-4' : 'h-5'
  const shift = 'transition-[left,width] duration-500 ease-out'

  return (
    <div role="img" aria-label={summary} className={cn('relative', height, className)}>
      {/* Behind: what happened. */}
      <span
        aria-hidden
        className={cn('absolute top-1/2 left-0 -translate-y-1/2 rounded-l-full', track, shift, draw && 'route-draw')}
        style={{ width: pct(past.length), backgroundColor: color, animationDelay: `${delay}ms` }}
      />
      {missedAt.map((index) => (
        <span
          key={index}
          aria-hidden
          className={cn(
            'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-coral ring-2 ring-night',
            stop,
            draw && 'station-in'
          )}
          style={{ left: pct(index + 0.5), animationDelay: `${delay + 250 + (index / total) * 600}ms` }}
        />
      ))}

      {/* Ahead: the classes needed, then the ones that can go. */}
      {remaining > 0 ? (
        <>
          <span
            aria-hidden
            className={cn('absolute top-1/2 -translate-y-1/2 bg-snow/30', future, shift)}
            style={{ left: pct(past.length), width: pct(must) }}
          />
          {lost > 0 ? (
            <span
              aria-hidden
              className={cn('absolute top-1/2 -translate-y-1/2', future, shift)}
              style={{
                left: pct(past.length + must),
                width: pct(lost),
                backgroundImage: 'repeating-linear-gradient(90deg, var(--color-coral) 0 6px, transparent 6px 10px)'
              }}
            />
          ) : null}
          {free > 0 ? (
            <span
              aria-hidden
              className={cn('absolute top-1/2 -translate-y-1/2', future, shift)}
              style={{
                left: pct(past.length + must + lost),
                width: pct(free),
                backgroundImage: 'repeating-linear-gradient(90deg, var(--color-lime) 0 6px, transparent 6px 10px)'
              }}
            />
          ) : null}
          {/* The terminus: the last day of classes. */}
          <span
            aria-hidden
            className={cn('absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/2 rounded-full bg-night ring-2', stop)}
            style={{ '--tw-ring-color': free > 0 ? 'var(--color-lime)' : 'rgb(244 242 236 / 0.45)' } as React.CSSProperties}
          />
        </>
      ) : null}

      {/* Today's station. */}
      <span
        aria-hidden
        className={cn(
          'absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-snow',
          station,
          shift,
          draw && 'station-in'
        )}
        style={{ left: pct(past.length), borderColor: 'var(--color-night)', animationDelay: `${delay + 650}ms` }}
      />
    </div>
  )
}

/** The key for a route, for the screens that show it large. */
export function RouteLegend({ color, className }: { color: string; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-x-4 gap-y-2 text-[0.75rem] font-medium text-snow-muted', className)}>
      <li className="flex items-center gap-2">
        <span aria-hidden className="h-1.5 w-5 rounded-full" style={{ backgroundColor: color }} />
        Attended
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="size-2.5 rounded-full bg-coral" />
        Missed
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="size-3 rounded-full border-[3px] border-night bg-snow ring-1 ring-snow/40" />
        Today
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden className="h-1 w-5 rounded-full bg-snow/30" />
        Must attend
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden
          className="h-1 w-5"
          style={{ backgroundImage: 'repeating-linear-gradient(90deg, var(--color-lime) 0 5px, transparent 5px 8px)' }}
        />
        Can skip
      </li>
    </ul>
  )
}
