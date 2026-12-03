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
import { CalendarDays, CalendarOff, ChevronLeft, ChevronRight } from 'lucide-react'
import { Empty } from '../components/Empty'
import { Hero } from '../components/Hero'
import { Paper } from '../components/Panel'
import { Sheet } from '../components/Sheet'
import { Stamp } from '../components/Stamp'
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
      <div className="px-2 md:px-0">
        <Hero
          title="Calendar"
          lines={[{ text: 'Fill in', light: true }, { text: 'the gaps' }]}
          eyebrow="Backfill any day"
          aside={<Stamp text="Calendar" tone="violet" size={92} icon={<CalendarDays size={20} strokeWidth={2} />} />}
          action={
            atCurrentMonth ? null : (
              <button
                type="button"
                onClick={() => setMonth(startOfMonth(keyToDate(today)))}
                className="inline-flex h-9 items-center rounded-full border-[1.5px] border-snow/70 px-4 text-[0.82rem] font-semibold text-snow active:opacity-60"
              >
                Today
              </button>
            )
          }
        />
      </div>

      {/* The month never needs the whole width of a desktop; past a point the
          cells just get larger without telling you anything more. */}
      <Paper className="md:mx-auto md:max-w-[36rem]">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 aria-live="polite" className="min-w-0 truncate text-[1.6rem] leading-none font-extrabold tracking-[-0.035em]">
            {format(month, 'MMMM')}{' '}
            <span className="font-light text-ink-muted italic">{format(month, 'yyyy')}</span>
          </h2>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setMonth((value) => subMonths(value, 1))}
              className="grid h-10 w-10 place-items-center rounded-full bg-mist text-ink transition-colors hover:bg-ink hover:text-snow active:opacity-60"
            >
              <ChevronLeft size={18} strokeWidth={2.4} />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setMonth((value) => addMonths(value, 1))}
              className="grid h-10 w-10 place-items-center rounded-full bg-mist text-ink transition-colors hover:bg-ink hover:text-snow active:opacity-60"
            >
              <ChevronRight size={18} strokeWidth={2.4} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 border-b border-line pb-2" role="presentation">
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
            <span key={weekday} className="text-center text-[0.78rem] text-ink-faint italic">
              {WEEKDAY_LABELS[weekday].slice(0, 2)}
            </span>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7">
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
                  'relative grid aspect-square place-items-center text-[0.95rem] font-semibold tabular-nums md:text-[1.02rem]',
                  future ? 'text-ink-faint/45' : 'active:opacity-60',
                  outside && !future && 'text-ink-faint'
                )}
              >
                <span
                  className={cn(
                    'grid h-9 w-9 place-items-center rounded-full md:h-11 md:w-11',
                    isToday && 'bg-ink text-snow',
                    !isToday && !outside && !future && (off ? 'text-ink-faint' : 'text-ink'),
                    off && !isToday && !future && 'font-normal line-through decoration-ink-faint/70',
                    // With a pointer, days invite a click.
                    !isToday && !future && 'md:transition-colors md:hover:bg-mist'
                  )}
                >
                  {format(day, 'd')}
                </span>
                {mark !== 'none' ? (
                  <span
                    aria-hidden
                    className={cn(
                      'absolute bottom-0.5 h-1.5 w-1.5 rounded-full md:bottom-1',
                      mark === 'absent' && 'bg-coral',
                      mark === 'present' && 'bg-lime',
                      mark === 'off' && 'bg-ink-faint'
                    )}
                  />
                ) : null}
              </button>
            )
          })}
        </div>

        <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4">
          {(
            [
              ['bg-lime', 'Attended'],
              ['bg-coral', 'Missed'],
              ['bg-ink-faint', 'Off']
            ] as const
          ).map(([color, text]) => (
            <li key={text} className="flex items-center gap-2 text-[0.8rem] text-ink-muted italic">
              <span aria-hidden className={cn('h-2 w-2 rounded-full', color)} />
              {text}
            </li>
          ))}
          {terms.length > 0 ? (
            <li className="flex items-center gap-2 text-[0.8rem] text-ink-muted italic">
              <span aria-hidden className="text-ink-faint not-italic line-through">7</span>
              No classes
            </li>
          ) : null}
        </ul>
      </Paper>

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
            icon={<CalendarOff size={18} strokeWidth={2} />}
            title="No classes expected"
            text={
              selectedHasTimetable
                ? `${selectedReason}. If a class met anyway, show the timetable to mark it.`
                : `${selectedReason}, and no subject meets on this weekday.`
            }
            action={
              selectedHasTimetable ? (
                <button type="button" className="btn-primary" onClick={() => setRevealed(selected)}>
                  Show timetable
                </button>
              ) : null
            }
          />
        ) : selectedSessions.length === 0 ? (
          <Empty
            icon={<CalendarOff size={18} strokeWidth={2} />}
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
                className="mb-5 inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-4 text-[0.82rem] font-semibold active:opacity-60"
              >
                Show full timetable
              </button>
            ) : null}

            <div className="mb-7 flex gap-3">
              <button type="button" className="btn-primary flex-1" onClick={() => markWholeDay('present')}>
                All present
              </button>
              <button type="button" className="btn-secondary flex-1" onClick={() => markWholeDay('holiday')}>
                Day off
              </button>
            </div>

            <div className="space-y-6">
              {selectedSessions.map((slot) => (
                <div key={`${slot.subject.id}-${slot.sessionIndex}`}>
                  <div className="mb-3 flex items-center gap-2.5">
                    <span
                      aria-hidden
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: slot.subject.color }}
                    />
                    <p className="min-w-0 flex-1 truncate text-[1rem] font-bold tracking-[-0.015em]">
                      {slot.subject.name}
                    </p>
                    <span className="shrink-0 text-[0.8rem] text-ink-muted italic">
                      {slot.sessionIndex > 1
                        ? `Session ${slot.sessionIndex}`
                        : SUBJECT_TYPE_LABELS[slot.subject.subjectType]}
                    </span>
                  </div>

                  {slot.unscheduled ? (
                    <p className="mb-2.5 text-[0.78rem] text-ink-faint italic">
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
