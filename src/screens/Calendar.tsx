import { useMemo, useState, type WheelEvent } from 'react'
import { motion } from 'motion/react'
import { addMonths, format, isSameMonth, startOfMonth, subMonths } from 'date-fns'
import { CalendarOff, ChevronLeft, ChevronRight } from '../components/Icons'
import { Empty } from '../components/Empty'
import { MonthGrid, offReason, useDayMarks } from '../components/MonthGrid'
import { StatRow } from '../components/Panel'
import { RouteBullet } from '../components/Route'
import { PixelSprite } from '../components/Pixel'
import { Sheet } from '../components/Sheet'
import { StatusControl } from '../components/StatusControl'
import { cn } from '../lib/cn'
import { dateKey, keyToDate } from '../lib/date'
import { sessionsForDate } from '../lib/schedule'
import { useStore } from '../lib/store'
import { dayStatus } from '../lib/term'
import { useMediaQuery } from '../lib/useMediaQuery'
import { useTodayKey } from '../lib/useTodayKey'
import { SUBJECT_TYPE_LABELS, type AttendanceStatus, type Subject, type Term } from '../types'

const NO_TERMS: Term[] = []

/*
  The month as a wall calendar, every kept day crossed off with a marker.

  On a phone, a day opens in a sheet. On a desktop there is room for both at
  once: the month on the left, the chosen day on the right, already open on
  today, so filling in the week is a row of taps with nothing to dismiss.
*/
export function Calendar() {
  const { subjects, records, profile, setRecords } = useStore()
  const today = useTodayKey()
  const terms = profile?.terms ?? NO_TERMS
  const wide = useMediaQuery('(min-width: 1024px)')

  const [month, setMonth] = useState(() => startOfMonth(keyToDate(today)))
  const [picked, setPicked] = useState<string | null>(null)
  // On a desktop the day panel is always open; it starts on today.
  const selected = picked ?? (wide ? today : null)

  const marks = useDayMarks(records)

  const { totals, bySubject } = useMemo(() => {
    const prefix = dateKey(month).slice(0, 7)
    const counts = { present: 0, absent: 0, cancelled: 0, holiday: 0 }
    const bySubject = new Map<string, { attended: number; held: number }>()
    for (const record of records) {
      if (!record.recordDate.startsWith(prefix)) continue
      counts[record.status]++
      if (record.status !== 'present' && record.status !== 'absent') continue
      const row = bySubject.get(record.subjectId) ?? { attended: 0, held: 0 }
      row.held++
      if (record.status === 'present') row.attended++
      bySubject.set(record.subjectId, row)
    }
    return { totals: counts, bySubject }
  }, [records, month])

  const atCurrentMonth = isSameMonth(month, keyToDate(today))
  const kept = [...marks].filter(([key, mark]) => key.startsWith(dateKey(month).slice(0, 7)) && mark === 'present').length

  const rows = subjects.flatMap((subject) => {
    const row = bySubject.get(subject.id)
    return row ? [{ subject, ...row }] : []
  })

  const recap = <Recap month={month} kept={kept} totals={totals} rows={rows} paged={wide} />

  return (
    <div className="flex flex-1 flex-col">
      <header className="px-1 pt-2 pb-5 md:pt-1 lg:flex lg:items-baseline lg:gap-4 lg:pb-4">
        <h1 className="poster text-[clamp(2.5rem,10vw,4rem)] lg:text-[clamp(2.75rem,3.4vw,3.75rem)]">Calendar</h1>
        <p className="poster text-[clamp(2.5rem,10vw,4rem)] text-snow-faint lg:text-[clamp(2.75rem,3.4vw,3.75rem)]">
          Catch up any day
        </p>
      </header>

      <div className="flex flex-1 flex-col gap-3 lg:grid lg:min-h-[30rem] lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:gap-4">
        <section
          aria-label="Month"
          className="panel flex flex-col bg-night-raised px-3 pt-4 pb-4 md:px-6 md:pt-5 lg:col-span-7 lg:min-h-0"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 aria-live="polite" className="poster min-w-0 text-[1.375rem] md:text-[1.5rem]">
              {format(month, 'MMMM')} <span className="text-snow-faint">{format(month, 'yyyy')}</span>
            </h2>
            <div className="ml-auto flex shrink-0 gap-2">
              {!atCurrentMonth ? (
                <button
                  type="button"
                  onClick={() => setMonth(startOfMonth(keyToDate(today)))}
                  className="keycap h-10 bg-snow px-4 text-[0.875rem] font-semibold text-night"
                >
                  Today
                </button>
              ) : null}
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setMonth((value) => subMonths(value, 1))}
                className="keycap grid size-10 place-items-center text-snow hover:bg-night-high"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setMonth((value) => addMonths(value, 1))}
                className="keycap grid size-10 place-items-center text-snow hover:bg-night-high"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="lg:mx-auto lg:min-h-0 lg:w-full lg:max-w-[52rem] lg:flex-1">
            <MonthGrid
              fill
              month={month}
              today={today}
              marks={marks}
              terms={terms}
              selected={wide ? selected : undefined}
              onSelect={setPicked}
            />
          </div>

          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-t border-night-line px-1 pt-4">
            {(
              [
                ['present', 'All attended'],
                ['absent', 'Missed a class'],
                ['off', 'Day off']
              ] as const
            ).map(([kind, text]) => (
              <li key={kind} className="flex items-center gap-2 text-[0.8125rem] text-snow-muted">
                <PixelSprite seed={kind + '7'} kind={kind} className="h-5" />
                {text}
              </li>
            ))}
            {terms.length > 0 ? (
              <li className="flex items-center gap-2 text-[0.8125rem] text-snow-muted">
                <span aria-hidden className="font-mono text-snow-faint line-through">
                  7
                </span>
                No classes
              </li>
            ) : null}
          </ul>
        </section>

        <div className="flex min-w-0 flex-col gap-3 lg:col-span-5 lg:min-h-0 lg:gap-4">
          {wide && selected ? (
            <section
              aria-label={format(keyToDate(selected), 'EEEE d MMMM')}
              className="paper panel flex min-h-[15rem] flex-[1_1_auto] flex-col px-5 pt-5 pb-4 md:px-6"
            >
              <DayHeading day={selected} today={today} terms={terms} />
              {/* The classes come first; the day's flower follows them, at the
                  foot of the panel when there is room and after a scroll when not. */}
              <div className="scroll-region scroll-fade -mx-1 mt-4 flex min-h-0 flex-1 flex-col px-1">
                <DayEditor
                  day={selected}
                  terms={terms}
                  subjects={subjects}
                  records={records}
                  setRecords={setRecords}
                />
                <DayBloom day={selected} mark={marks.get(selected)} />
              </div>
            </section>
          ) : null}
          {recap}
        </div>
      </div>

      {!wide ? (
        <Sheet
          open={selected !== null}
          onClose={() => setPicked(null)}
          title={selected ? format(keyToDate(selected), 'EEEE d MMMM') : ''}
          description={
            selected
              ? [selected === today ? 'Today' : null, offReason(dayStatus(terms, selected))]
                  .filter(Boolean)
                  .join(' · ') || undefined
              : undefined
          }
        >
          {selected ? (
            <DayEditor day={selected} terms={terms} subjects={subjects} records={records} setRecords={setRecords} />
          ) : null}
        </Sheet>
      ) : null}
    </div>
  )
}

type RecapRow = { subject: Subject; attended: number; held: number }

/**
 * The month in figures, then by subject. On a phone the two sit one above
 * the other. On a desktop they are two pages of one card, side by side on a
 * track: the totals by default, the subject list a tap or a sideways swipe
 * away, with the card's whole height to itself, so no subject is ever
 * squeezed out of sight however many there are.
 */
function Recap({
  month,
  kept,
  totals,
  rows,
  paged
}: {
  month: Date
  kept: number
  totals: { present: number; absent: number; cancelled: number; holiday: number }
  rows: RecapRow[]
  paged: boolean
}) {
  const [page, setPage] = useState<'totals' | 'subjects'>('totals')
  const pager = paged && rows.length > 0
  const showing = pager ? page : 'totals'

  const keptLabel = (
    <span className="mono-label text-snow-faint">
      {kept} {kept === 1 ? 'day' : 'days'} kept
    </span>
  )
  const figures = (
    <StatRow
      surface="night"
      className="shrink-0"
      items={[
        { label: 'Present', value: String(totals.present), tone: 'good' },
        { label: 'Absent', value: String(totals.absent), tone: totals.absent ? 'bad' : 'default' },
        { label: 'Off', value: String(totals.cancelled + totals.holiday) }
      ]}
    />
  )
  const footnote = (
    <p className="shrink-0 text-[0.8125rem] text-snow-faint">Holidays and cancelled classes never count against you.</p>
  )
  const list = (border: boolean) => (
    <ul
      className={cn(
        'scroll-region scroll-fade min-h-0 space-y-2.5',
        border && 'border-t border-night-line pt-4'
      )}
    >
      {rows.map(({ subject, attended, held }) => (
        <li className="flex items-center gap-2.5 text-[0.875rem] font-semibold" key={subject.id}>
          <RouteBullet subject={subject} size="sm" />
          <span className="truncate">{subject.name}</span>
          <span className="ml-auto shrink-0 font-mono text-[0.8125rem] text-snow-muted">
            {attended} / {held}
          </span>
        </li>
      ))}
    </ul>
  )

  // A two-finger swipe on a trackpad turns the page, as it would in a native app.
  const onWheel = (event: WheelEvent) => {
    if (!pager || Math.abs(event.deltaX) < 24 || Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.5) return
    setPage(event.deltaX > 0 ? 'subjects' : 'totals')
  }

  if (!pager) {
    return (
      <aside aria-labelledby="recap" className="panel flex flex-col bg-night-raised px-4 pt-4 pb-4 md:px-6 md:pt-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="recap" className="poster text-[1.375rem] md:text-[1.5rem]">
            {format(month, 'MMMM')} recap
          </h2>
          {keptLabel}
        </div>
        <div className="mt-4">{figures}</div>
        {rows.length > 0 ? <div className="mt-4">{list(true)}</div> : null}
        <div className="mt-auto pt-4">{footnote}</div>
      </aside>
    )
  }

  return (
    <aside
      aria-labelledby="recap"
      onWheel={onWheel}
      className="panel flex min-h-[13.25rem] flex-[1_1000_auto] [@media(max-height:760px)]:min-h-[11.5rem] flex-col overflow-hidden bg-night-raised px-6 pt-5 pb-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="recap" className="poster text-[1.5rem]">
          {format(month, 'MMMM')} recap
        </h2>
        <div role="tablist" aria-label="Recap view" className="flex shrink-0 rounded-full bg-night p-0.5">
          {(
            [
              ['totals', 'Totals'],
              ['subjects', 'Subjects']
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              role="tab"
              type="button"
              id={`recap-tab-${key}`}
              aria-selected={showing === key}
              aria-controls={`recap-page-${key}`}
              onClick={() => setPage(key)}
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                  const next = event.key === 'ArrowRight' ? 'subjects' : 'totals'
                  setPage(next)
                  document.getElementById(`recap-tab-${next}`)?.focus()
                }
              }}
              tabIndex={showing === key ? 0 : -1}
              className={cn(
                'relative h-8 rounded-full px-3.5 text-[0.75rem] font-semibold transition-colors duration-150',
                showing === key ? 'text-night' : 'text-snow-muted hover:text-snow'
              )}
            >
              {showing === key ? (
                <motion.span
                  layoutId="recap-page"
                  className="absolute inset-0 rounded-full bg-snow"
                  transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                />
              ) : null}
              <span className={cn('relative', showing === key && 'pixel-label')}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Two pages on one track; the card is the window onto it. */}
      <div className="relative -mx-6 mt-4 min-h-0 flex-1 overflow-hidden">
        <motion.div
          className="flex h-full w-[200%]"
          initial={false}
          animate={{ x: showing === 'totals' ? '0%' : '-50%' }}
          transition={{ type: 'spring', duration: 0.5, bounce: 0 }}
        >
          <div
            id="recap-page-totals"
            role="tabpanel"
            aria-labelledby="recap-tab-totals"
            inert={showing !== 'totals'}
            className="flex h-full w-1/2 min-w-0 flex-col overflow-hidden px-6"
          >
            {figures}
            <div className="mt-auto flex items-end justify-between gap-4 pt-4 [@media(max-height:760px)]:hidden">
              {footnote}
              {keptLabel}
            </div>
          </div>
          <div
            id="recap-page-subjects"
            role="tabpanel"
            aria-labelledby="recap-tab-subjects"
            inert={showing !== 'subjects'}
            className="flex h-full w-1/2 min-w-0 flex-col px-6"
          >
            {list(true)}
          </div>
        </motion.div>
      </div>
    </aside>
  )
}

/**
 * The day's flower, large, under its classes: what marking the day grows.
 * Until it is marked, a dotted outline of one waits in its place.
 */
function DayBloom({ day, mark }: { day: string; mark?: 'none' | 'present' | 'absent' | 'off' }) {
  const kind = mark && mark !== 'none' ? mark : null
  return (
    <div className="relative isolate mt-auto flex shrink-0 items-center gap-4 overflow-hidden rounded-2xl bg-mist px-4 py-3">
      {kind ? (
        <PixelSprite seed={day} kind={kind} fresh className="h-14 shrink-0" />
      ) : (
        <span className="grid h-14 w-12 shrink-0 grid-cols-4 place-items-center gap-0.5">
          {Array.from({ length: 16 }, (_, index) => (
            <span key={index} className="size-1.5 rounded-full bg-ink/20" />
          ))}
        </span>
      )}
      <p className="text-[0.875rem] leading-snug text-ink-muted">
        {kind === 'present'
          ? 'Every class kept. This flower is now in your semester garden.'
          : kind === 'absent'
            ? 'A class was missed, so the day shows as a cross.'
            : kind === 'off'
              ? 'A day off. It never counts against you.'
              : 'Mark this day to grow its flower.'}
      </p>
    </div>
  )
}

function DayHeading({ day, today, terms }: { day: string; today: string; terms: Term[] }) {
  const reason = offReason(dayStatus(terms, day))
  return (
    <div className="border-b border-line pb-3">
      <p className="mono-label text-ink-faint">
        {[day === today ? 'Today' : null, reason].filter(Boolean).join(' · ') || 'Selected day'}
      </p>
      <h2 className="poster mt-1.5 text-[1.5rem] md:text-[1.9rem] lg:[@media(max-height:760px)]:text-[1.5rem]">{format(keyToDate(day), 'EEEE d MMMM')}</h2>
    </div>
  )
}

type Store = ReturnType<typeof useStore>

/**
 * One day's classes, each with its four states, plus the two shortcuts that
 * fill a whole day. The same editor sits in the phone's sheet and the
 * desktop's side panel.
 */
function DayEditor({
  day,
  terms,
  subjects,
  records,
  setRecords
}: {
  day: string
  terms: Term[]
  subjects: Store['subjects']
  records: Store['records']
  setRecords: Store['setRecords']
}) {
  /** A day off whose timetable was asked for anyway, for a class that met. */
  const [revealed, setRevealed] = useState<string | null>(null)
  const active = useMemo(() => subjects.filter((subject) => !subject.isArchived), [subjects])

  const reason = offReason(dayStatus(terms, day))
  const showTimetable = reason === null || revealed === day

  const sessions = useMemo(
    () => sessionsForDate(active, records, day, showTimetable),
    [active, records, day, showTimetable]
  )
  const hasTimetable = useMemo(() => sessionsForDate(active, [], day).length > 0, [active, day])

  const statuses = useMemo(() => {
    const map = new Map<string, AttendanceStatus>()
    for (const record of records) {
      if (record.recordDate === day) map.set(`${record.subjectId}|${record.sessionIndex}`, record.status)
    }
    return map
  }, [records, day])

  const markWholeDay = (status: AttendanceStatus) =>
    void setRecords(
      sessions.map((slot) => ({
        subjectId: slot.subject.id,
        recordDate: day,
        sessionIndex: slot.sessionIndex,
        status
      }))
    )

  if (sessions.length === 0 && !showTimetable) {
    return (
      <Empty
        icon={<CalendarOff size={18} />}
        title="No classes expected"
        text={
          hasTimetable
            ? `${reason}. If a class met anyway, show the timetable to mark it.`
            : `${reason}, and no subject meets on this weekday.`
        }
        action={
          hasTimetable ? (
            <button type="button" className="btn-primary" onClick={() => setRevealed(day)}>
              Show timetable
            </button>
          ) : null
        }
      />
    )
  }

  if (sessions.length === 0) {
    return (
      <Empty
        icon={<CalendarOff size={18} />}
        title="Nothing scheduled"
        text="No subject meets on this day, so there is nothing to record."
      />
    )
  }

  return (
    <>
      {/* Records on a day off are shown, but the rest of the timetable stays
          hidden until asked for. */}
      {!showTimetable && hasTimetable ? (
        <button
          type="button"
          onClick={() => setRevealed(day)}
          className="mb-5 inline-flex h-9 items-center gap-1.5 self-start rounded-full border-[1.5px] border-ink px-4 text-[0.8125rem] font-semibold active:scale-[0.97]"
        >
          Show full timetable
        </button>
      ) : null}

      <div className="mb-6 flex gap-2.5">
        <button type="button" className="btn-primary flex-1" onClick={() => markWholeDay('present')}>
          All present
        </button>
        <button type="button" className="btn-secondary flex-1" onClick={() => markWholeDay('holiday')}>
          Day off
        </button>
      </div>

      <div className="mb-5 space-y-5">
        {sessions.map((slot) => (
          <div key={`${slot.subject.id}-${slot.sessionIndex}`}>
            <div className="mb-2.5 flex items-center gap-2.5">
              <RouteBullet subject={slot.subject} size="sm" />
              <p className="min-w-0 flex-1 truncate text-[1rem] font-bold tracking-[-0.015em]">{slot.subject.name}</p>
              <span className={cn('mono-label shrink-0 text-ink-faint')}>
                {slot.sessionIndex > 1 ? `Session ${slot.sessionIndex}` : SUBJECT_TYPE_LABELS[slot.subject.subjectType]}
              </span>
            </div>

            {slot.unscheduled ? (
              <p className="mb-2.5 text-[0.8125rem] text-ink-faint">Recorded before the timetable changed</p>
            ) : null}

            <StatusControl
              value={statuses.get(`${slot.subject.id}|${slot.sessionIndex}`)}
              layoutId={`cal-${slot.subject.id}-${slot.sessionIndex}`}
              label={`${slot.subject.name} attendance`}
              onChange={(status) =>
                void setRecords([
                  {
                    subjectId: slot.subject.id,
                    recordDate: day,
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
  )
}
