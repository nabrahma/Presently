import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths
} from 'date-fns'
import { CalendarOff, ChevronLeft, ChevronRight } from 'lucide-react'
import { Empty } from '../components/Empty'
import { Panel } from '../components/Panel'
import { ScreenHead } from '../components/Shell'
import { Sheet } from '../components/Sheet'
import { StatusControl } from '../components/StatusControl'
import { cn } from '../lib/cn'
import { dateKey, keyToDate } from '../lib/date'
import { sessionsForDate } from '../lib/schedule'
import { useStore } from '../lib/store'
import { dayStatus, hasClasses, termName, type DayStatus } from '../lib/term'
import { useTodayKey } from '../lib/useTodayKey'
import { SUBJECT_TYPE_LABELS, WEEKDAY_LABELS, type AttendanceStatus, type Term } from '../types'

type DayMark = 'none' | 'present' | 'absent' | 'off'

const NO_TERMS: Term[] = []

/** Why a day has no classes, in a few words. Null on a teaching day. */
function offReason(status: DayStatus): string | null {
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

export function Calendar() {
  const { subjects, records, profile, setRecords } = useStore()
  const today = useTodayKey()
  const terms = profile?.terms ?? NO_TERMS

  const [month, setMonth] = useState(() => startOfMonth(keyToDate(today)))
  const [selected, setSelected] = useState<string | null>(null)
  /** A day off whose timetable was asked for anyway, for a class that met. */
  const [revealed, setRevealed] = useState<string | null>(null)

  const active = useMemo(() => subjects.filter((subject) => !subject.isArchived), [subjects])

  const selectedReason = useMemo(
    () => (selected ? offReason(dayStatus(terms, selected)) : null),
    [selected, terms]
  )
  const showTimetable = selectedReason === null || revealed === selected

  const grid = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 })
      }),
    [month]
  )

  /** One pass over records; filtering per day would rescan the set 42 times. */
  const marks = useMemo(() => {
    const byDate = new Map<string, AttendanceStatus[]>()
    for (const record of records) {
      const list = byDate.get(record.recordDate)
      if (list) list.push(record.status)
      else byDate.set(record.recordDate, [record.status])
    }

    const result = new Map<string, DayMark>()
    for (const [key, statuses] of byDate) {
      if (statuses.includes('absent')) result.set(key, 'absent')
      else if (statuses.includes('present')) result.set(key, 'present')
      else result.set(key, 'off')
    }
    return result
  }, [records])

  const selectedSessions = useMemo(
    () => (selected ? sessionsForDate(active, records, selected, showTimetable) : []),
    [active, records, selected, showTimetable]
  )

  /** Whether the day's weekday has anything on the timetable to reveal. */
  const selectedHasTimetable = useMemo(() => {
    if (!selected) return false
    return sessionsForDate(active, [], selected).length > 0
  }, [active, selected])

  const selectedRecords = useMemo(() => {
    const map = new Map<string, AttendanceStatus>()
    if (!selected) return map
    for (const record of records) {
      if (record.recordDate === selected) {
        map.set(`${record.subjectId}|${record.sessionIndex}`, record.status)
      }
    }
    return map
  }, [records, selected])

  const markWholeDay = (status: AttendanceStatus) => {
    if (!selected) return
    void setRecords(
      selectedSessions.map((slot) => ({
        subjectId: slot.subject.id,
        recordDate: selected,
        sessionIndex: slot.sessionIndex,
        status
      }))
    )
  }

  const atCurrentMonth = isSameMonth(month, keyToDate(today))

  return (
    <>
      <ScreenHead
        label="Backfill"
        title="Calendar"
        action={
          atCurrentMonth ? null : (
            <button
              type="button"
              onClick={() => setMonth(startOfMonth(keyToDate(today)))}
              className="font-mono text-[0.65rem] tracking-[0.1em] text-accent uppercase active:opacity-60"
            >
              Today
            </button>
          )
        }
      />

      {/* The month never needs the whole width of a desktop; past a point the
          cells just get larger without telling you anything more. */}
      <Panel className="px-3 py-4 md:mx-auto md:max-w-[34rem] md:px-5 md:py-6">
        <div className="mb-4 flex items-center justify-between px-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonth((value) => subMonths(value, 1))}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-muted active:opacity-60"
          >
            <ChevronLeft size={16} />
          </button>
          <h2 aria-live="polite" className="readout text-[0.9rem] tracking-[0.04em] uppercase">
            {format(month, 'MMM yyyy')}
          </h2>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth((value) => addMonths(value, 1))}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-muted active:opacity-60"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="grid grid-cols-7" role="presentation">
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
            <span
              key={weekday}
              className="pb-2 text-center font-mono text-[0.58rem] tracking-[0.08em] text-ink-faint uppercase"
            >
              {WEEKDAY_LABELS[weekday].slice(0, 1)}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {grid.map((day) => {
            const key = dateKey(day)
            const outside = !isSameMonth(day, month)
            const future = key > today
            const isToday = key === today
            const mark = marks.get(key) ?? 'none'
            const status = dayStatus(terms, key)
            // Breaks and days outside a term are faded and struck through:
            // nothing is expected of them, and they must not look like the
            // days of another month, which are only faded.
            const off = !hasClasses(status)
            const reason = off ? offReason(status) : null

            return (
              <button
                key={key}
                type="button"
                disabled={future}
                onClick={() => setSelected(key)}
                aria-label={`${format(day, 'EEEE d MMMM yyyy')}${reason ? `, ${reason}` : ''}${
                  future ? ', in the future' : mark === 'none' ? ', nothing recorded' : ', has records'
                }`}
                aria-current={isToday ? 'date' : undefined}
                className={cn(
                  'relative grid aspect-square place-items-center font-mono text-[0.76rem] tabular-nums md:text-[0.85rem]',
                  future ? 'text-ink-faint/30' : 'active:opacity-60',
                  outside && !future && 'text-ink-faint'
                )}
              >
                <span
                  className={cn(
                    'grid h-8 w-8 place-items-center rounded-full md:h-10 md:w-10',
                    isToday && 'bg-accent text-bg',
                    !isToday && !outside && !future && (off ? 'text-ink-faint' : 'text-ink'),
                    off && !isToday && !future && 'line-through decoration-ink-faint/60',
                    // With a pointer, days invite a click.
                    !isToday && !future && 'md:transition-colors md:hover:bg-elevated'
                  )}
                >
                  {format(day, 'd')}
                </span>
                {mark !== 'none' && !isToday ? (
                  <span
                    aria-hidden
                    className={cn(
                      'absolute bottom-1 h-1 w-1 rounded-full',
                      mark === 'absent' && 'bg-danger',
                      mark === 'present' && 'bg-accent',
                      mark === 'off' && 'bg-ink-faint'
                    )}
                  />
                ) : null}
              </button>
            )
          })}
        </div>
      </Panel>

      <ul className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2">
        {(
          [
            ['bg-accent', 'Attended'],
            ['bg-danger', 'Missed'],
            ['bg-ink-faint', 'Off']
          ] as const
        ).map(([color, text]) => (
          <li key={text} className="label flex items-center gap-1.5">
            <span aria-hidden className={cn('h-1 w-1 rounded-full', color)} />
            {text}
          </li>
        ))}
        {terms.length > 0 ? (
          <li className="label flex items-center gap-1.5">
            <span aria-hidden className="font-mono text-ink-faint line-through">7</span>
            No classes
          </li>
        ) : null}
      </ul>

      <Sheet
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? format(keyToDate(selected), 'EEEE d MMMM') : ''}
        description={
          [selected === today ? 'Today' : null, selectedReason].filter(Boolean).join(' · ') ||
          undefined
        }
      >
        {selectedSessions.length === 0 && !showTimetable ? (
          <Empty
            icon={<CalendarOff size={18} strokeWidth={1.8} />}
            title="No classes expected"
            text={
              selectedHasTimetable
                ? `${selectedReason}. If a class met anyway, show the timetable to mark it.`
                : `${selectedReason}, and no subject meets on this weekday.`
            }
            action={
              selectedHasTimetable ? (
                <button type="button" className="btn-secondary" onClick={() => setRevealed(selected)}>
                  Show timetable
                </button>
              ) : null
            }
          />
        ) : selectedSessions.length === 0 ? (
          <Empty
            icon={<CalendarOff size={18} strokeWidth={1.8} />}
            title="Nothing scheduled"
            text="No subject meets on this day, so there is nothing to record."
          />
        ) : (
          <>
            {/* Records on a day off are shown, but the rest of the timetable
                stays hidden until asked for. */}
            {!showTimetable && selectedHasTimetable ? (
              <button
                type="button"
                onClick={() => setRevealed(selected)}
                className="mb-5 font-mono text-[0.65rem] tracking-[0.1em] text-accent uppercase active:opacity-60"
              >
                +Show full timetable
              </button>
            ) : null}

            <div className="mb-6 flex gap-3">
              <button type="button" className="btn-secondary flex-1" onClick={() => markWholeDay('present')}>
                All present
              </button>
              <button type="button" className="btn-secondary flex-1" onClick={() => markWholeDay('holiday')}>
                Day off
              </button>
            </div>

            <div className="space-y-5">
              {selectedSessions.map((slot) => (
                <div key={`${slot.subject.id}-${slot.sessionIndex}`}>
                  <div className="mb-2.5 flex items-center gap-2">
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: slot.subject.color }}
                    />
                    <p className="min-w-0 flex-1 truncate text-[0.85rem]">{slot.subject.name}</p>
                    <span className="label shrink-0">
                      {slot.sessionIndex > 1
                        ? `S${slot.sessionIndex}`
                        : SUBJECT_TYPE_LABELS[slot.subject.subjectType]}
                    </span>
                  </div>

                  {slot.unscheduled ? (
                    <p className="mb-2 font-mono text-[0.6rem] tracking-[0.06em] text-ink-faint uppercase">
                      Recorded before the timetable changed
                    </p>
                  ) : null}

                  <StatusControl
                    value={selectedRecords.get(`${slot.subject.id}|${slot.sessionIndex}`)}
                    layoutId={`cal-${slot.subject.id}-${slot.sessionIndex}`}
                    label={`${slot.subject.name} attendance`}
                    onChange={(status) =>
                      void setRecords([
                        {
                          subjectId: slot.subject.id,
                          recordDate: selected!,
                          sessionIndex: slot.sessionIndex,
                          status
                        }
                      ])
                    }
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </Sheet>
    </>
  )
}
