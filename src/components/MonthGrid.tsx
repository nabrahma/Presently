import { useEffect, useMemo, useRef } from 'react'
import { eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { cn } from '../lib/cn'
import { dateKey } from '../lib/date'
import { dayStatus, hasClasses, termName, type DayStatus } from '../lib/term'
import type { AttendanceRecord, Term } from '../types'
import { WEEKDAY_LABELS } from '../types'
import { PixelSprite } from './Pixel'

export type DayMark = 'none' | 'present' | 'absent' | 'off'

/** One pass over the records: what each day looks like when crossed off. */
export function useDayMarks(records: AttendanceRecord[]) {
  return useMemo(() => {
    const byDate = new Map<string, Set<string>>()
    for (const record of records) {
      const set = byDate.get(record.recordDate)
      if (set) set.add(record.status)
      else byDate.set(record.recordDate, new Set([record.status]))
    }

    const result = new Map<string, DayMark>()
    for (const [key, statuses] of byDate) {
      if (statuses.has('absent')) result.set(key, 'absent')
      else if (statuses.has('present')) result.set(key, 'present')
      else result.set(key, 'off')
    }
    return result
  }, [records])
}

/** Why a day has no classes, in a few words. Null on a teaching day. */
export function offReason(status: DayStatus): string | null {
  switch (status.kind) {
    case 'break':
      return status.pause.label
    case 'before':
      return `Before ${termName(status.next)}`
    case 'between':
      return 'Between semesters'
    case 'after':
      return `After ${termName(status.previous)}`
    default:
      return null
  }
}

/**
 * A month of days, each one crossed off with a marker once it is recorded.
 *
 * The full grid is the calendar's: every past day is a button that opens it.
 * The mini grid is a picture of the same thing for Today, with nothing to
 * press. A day that gets its first mark while on screen has its scribble
 * drawn in; the ones already there are simply there.
 */
export function MonthGrid({
  month,
  today,
  marks,
  terms,
  size = 'full',
  selected,
  onSelect,
  fill = false
}: {
  month: Date
  today: string
  marks: Map<string, DayMark>
  terms: Term[]
  size?: 'full' | 'mini'
  selected?: string | null
  onSelect?: (key: string) => void
  /** Stretch the weeks to the height of the parent, on a wide screen. */
  fill?: boolean
}) {
  const grid = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
      }),
    [month]
  )

  // Remember which days were already crossed off, so only new ones draw in.
  const seen = useRef<Map<string, DayMark> | null>(null)
  const previous = seen.current
  useEffect(() => {
    seen.current = new Map(marks)
  })

  const mini = size === 'mini'

  return (
    <div className={cn(fill && 'lg:flex lg:h-full lg:flex-col')}>
      <div className={cn('grid grid-cols-7', mini ? 'mb-1.5' : 'mb-2.5')} role="presentation">
        {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
          <span key={weekday} className="mono-label text-center text-snow-faint">
            {mini ? WEEKDAY_LABELS[weekday][0] : WEEKDAY_LABELS[weekday].slice(0, 3)}
          </span>
        ))}
      </div>

      <div
        key={month.getTime()}
        className={cn(
          'month-cells grid grid-cols-7',
          mini ? 'gap-1' : 'gap-1.5 md:gap-2',
          fill && 'lg:min-h-0 lg:flex-1 lg:auto-rows-fr'
        )}
      >
        {grid.map((day) => {
          const key = dateKey(day)
          const outside = !isSameMonth(day, month)
          const future = key > today
          const isToday = key === today
          const mark = marks.get(key) ?? 'none'
          const status = dayStatus(terms, key)
          // Breaks and days outside a term are struck through: nothing is
          // expected of them, and they must not look like another month's days.
          const off = !hasClasses(status)
          const reason = off ? offReason(status) : null
          const fresh = previous !== null && mark !== 'none' && previous.get(key) !== mark

          const face = (
            <>
              <span
                className={cn(
                  'absolute font-mono tabular-nums',
                  mini ? 'top-1 left-1.5 text-[0.6875rem]' : 'top-1.5 left-2 text-[0.6875rem] md:top-2 md:left-2.5 md:text-[0.8125rem]',
                  isToday ? 'font-bold text-night' : future || outside ? 'text-snow-faint' : 'text-snow-muted',
                  (isToday || selected === key) && 'pixel-label',
                  off && !isToday && !future && 'line-through decoration-snow-faint'
                )}
              >
                {format(day, 'd')}
              </span>
              {mark !== 'none' && !outside ? (
                <PixelSprite
                  seed={key}
                  kind={mark}
                  fresh={fresh}
                  className={cn(
                    'absolute',
                    mini ? 'right-[8%] bottom-[10%] h-[72%]' : 'bottom-[9%] left-1/2 h-[58%] -translate-x-1/2 lg:h-[66%]'
                  )}
                />
              ) : null}
            </>
          )

          const cell = cn(
            'relative min-w-0 overflow-hidden',
            mini ? 'h-8 rounded-[0.55rem]' : cn('aspect-square rounded-xl md:rounded-2xl', fill ? 'lg:aspect-auto' : 'lg:aspect-[1.55]'),
            outside
              ? 'bg-transparent'
              : isToday
                ? 'bg-snow'
                : future
                  ? 'bg-night-high/45'
                  : 'bg-night-high',
            selected === key && !isToday && 'ring-2 ring-lime ring-inset'
          )

          if (!onSelect) {
            return (
              <span key={key} aria-hidden className={cell}>
                {outside ? null : face}
              </span>
            )
          }

          return (
            <button
              key={key}
              type="button"
              disabled={future}
              onClick={() => onSelect(key)}
              aria-label={`${format(day, 'EEEE d MMMM yyyy')}${reason ? `, ${reason}` : ''}${
                future ? ', in the future' : mark === 'none' ? ', nothing recorded' : ', has records'
              }`}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={selected !== undefined ? selected === key : undefined}
              className={cn(
                cell,
                'transition-[background-color,scale] duration-150',
                !future && 'active:scale-[0.96]',
                !future && !isToday && 'md:hover:bg-night-line',
                outside && !future && 'opacity-50'
              )}
            >
              {face}
            </button>
          )
        })}
      </div>
    </div>
  )
}
