import { useMemo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  Check,
  CheckCheck,
  ChevronRight,
  Coffee,
  GraduationCap,
  TriangleAlert
} from '../components/Icons'
import { SubjectCode, abbreviation } from '../components/SubjectCode'
import { Empty } from '../components/Empty'
import { CalendarRunner, Underline } from '../components/Artwork'
import { DataRow, StatRow, TabButton } from '../components/Panel'
import { StatusControl } from '../components/StatusControl'
import { attendanceStats, standings, type AttendanceStats } from '../lib/attendanceMath'
import { formatDayMonth, formatWeekday, keyToDate, shiftKey } from '../lib/date'
import { sessionsForDate } from '../lib/schedule'
import { useStore } from '../lib/store'
import { ADD_TERM_PATH, dayStatus, hasClasses, termName, type DayStatus } from '../lib/term'
import { useTodayKey } from '../lib/useTodayKey'
import { SUBJECT_TYPE_LABELS, type AttendanceRecord, type Term } from '../types'

const NO_TERMS: Term[] = []

export function Today() {
  const { subjects, records, profile, setRecords } = useStore()
  const date = useTodayKey()
  const terms = profile?.terms ?? NO_TERMS

  const active = useMemo(() => subjects.filter((subject) => !subject.isArchived), [subjects])

  // A break or the vacation after a semester has no classes, whatever the
  // weekly timetable says.
  const status = useMemo(() => dayStatus(terms, date), [terms, date])
  const teaching = hasClasses(status)

  const sessions = useMemo(
    () => sessionsForDate(active, records, date, teaching),
    [active, records, date, teaching]
  )

  const marked = useMemo(() => {
    const map = new Map<string, AttendanceRecord>()
    for (const record of records) {
      if (record.recordDate === date) map.set(`${record.subjectId}|${record.sessionIndex}`, record)
    }
    return map
  }, [records, date])

  const unmarked = sessions.filter((slot) => !marked.has(`${slot.subject.id}|${slot.sessionIndex}`))

  /*
    Colleges hold each subject to its own target, so everything here is per
    subject. A pooled percentage looked reassuring while one subject sat below
    the line, and summing spare classes across subjects promised absences that
    no single subject could actually afford.

    Every figure comes from one pass over the records.
  */
  const { statsFor, lowest, leastSpare, below } = useMemo(() => {
    const bySubject = new Map<string, typeof records>()
    for (const record of records) {
      const list = bySubject.get(record.subjectId)
      if (list) list.push(record)
      else bySubject.set(record.subjectId, [record])
    }

    const scored = active.map((subject) => ({
      item: subject,
      stats: attendanceStats(bySubject.get(subject.id) ?? [], subject.targetPercentage),
      target: subject.targetPercentage
    }))

    return {
      statsFor: new Map(scored.map((entry) => [entry.item.id, entry.stats])),
      ...standings(scored)
    }
  }, [active, records])

  const markRest = () =>
    void setRecords(
      unmarked.map((slot) => ({
        subjectId: slot.subject.id,
        recordDate: date,
        sessionIndex: slot.sessionIndex,
        status: 'present' as const
      }))
    )

  const day = keyToDate(date)
  const weekday = formatWeekday(day)
  const dayMonth = formatDayMonth(day)
  const promptForDates = status.kind === 'unset' && active.length > 0

  return (
    <>
      <header className="@container flex items-center justify-between gap-2 px-2 pt-1 pb-2.5 md:px-0 md:pt-0 md:pb-5">
        <div className="min-w-0">
          <p className="mb-1 text-xs font-bold text-snow-muted md:mb-3 md:text-base">
            {eyebrowFor(status, sessions.length)}
          </p>
          <h1
            aria-label={`${weekday} ${dayMonth}`}
            style={{ '--day-fit': `${166 / (weekday.length + dayMonth.length + 1)}cqi` } as React.CSSProperties}
            className="poster text-[min(10.9cqi,4.6rem)] [overflow-wrap:anywhere] @4xl:text-[min(9.4cqi,var(--day-fit),6.5rem)]"
          >
            {weekday}
            <span className="hidden @4xl:inline">, </span>
            <span className="block text-violet @4xl:inline">
              <span className="relative">
                {dayMonth}
                <Underline />
              </span>
            </span>
          </h1>
        </div>
        <CalendarRunner className="w-[34%] max-w-40 shrink-0 @4xl:w-[21%] @4xl:max-w-[15rem]" />
      </header>

      <div className="today-layout grid grid-cols-1 items-start gap-2.5 md:grid-cols-[1.13fr_1fr] lg:grid-cols-[1.22fr_1fr] lg:gap-4">
        <div className="min-w-0">
          <section className="paper pixel-panel px-4 pt-2.5 pb-3.5 lg:px-6 lg:pt-4 lg:pb-5">
            <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
              <h2 className="poster text-[clamp(1.5rem,7.4vw,2rem)]">Daily check-in</h2>
              {unmarked.length > 0 && (
                <TabButton label="Mark the rest present" onClick={markRest} wide>
                  <CheckCheck size={17} />
                  All present
                </TabButton>
              )}
              {unmarked.length === 0 && sessions.length > 0 && (
                <span className="check-complete chip bg-lime text-ink">
                  <Check size={13} className="mr-1" />
                  Complete
                </span>
              )}
            </div>

            {sessions.length === 0 && !teaching ? (
              <div className="mt-4">
                <NoClasses status={status} />
              </div>
            ) : sessions.length === 0 ? (
              <div className="mt-4">
                <Empty
                  icon={<CalendarCheck size={18} />}
                  title={active.length === 0 ? 'No subjects yet' : 'Nothing scheduled'}
                  text={
                    active.length === 0
                      ? 'Add your subjects and the days they meet to start tracking.'
                      : 'Enjoy your free day. Check the calendar to catch up on past classes.'
                  }
                  action={
                    active.length === 0 ? (
                      <Link to="/subjects" className="btn-primary">
                        Add a subject
                      </Link>
                    ) : null
                  }
                />
              </div>
            ) : (
              <div>
                {sessions.map((slot) => {
                  const record = marked.get(`${slot.subject.id}|${slot.sessionIndex}`)
                  return (
                    <div
                      key={`${slot.subject.id}-${slot.sessionIndex}`}
                      className="slot space-y-2 border-b border-line py-2.5 last:border-0 last:pb-0"
                    >
                      <Link
                        to={`/subjects/${slot.subject.id}`}
                        className="flex items-center gap-3 hover:opacity-70"
                      >
                        <span
                          className="@container grid h-10 w-[3.65rem] shrink-0 place-items-center p-1.5 text-ink sm:w-[4.5rem]"
                          style={{ backgroundColor: `color-mix(in srgb, ${slot.subject.color} 24%, white)` }}
                        >
                          <SubjectCode label={abbreviation(slot.subject)} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[.94rem] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere] md:text-lg">
                            {slot.subject.name}
                          </p>
                          <p className="mt-0.5 text-[0.77rem] text-ink-muted [overflow-wrap:anywhere]">
                            {slot.subject.code && <span className="sr-only">{slot.subject.code} · </span>}
                            {SUBJECT_TYPE_LABELS[slot.subject.subjectType]}
                            {slot.sessionIndex > 1 ? ` · S${slot.sessionIndex}` : ''}
                            <MarginNote stats={statsFor.get(slot.subject.id)} />
                          </p>
                        </div>
                        <ChevronRight size={19} className="shrink-0" />
                      </Link>
                      <StatusControl
                        daily
                        layoutId={`${slot.subject.id}-${slot.sessionIndex}`}
                        value={record?.status}
                        label={`${slot.subject.name} attendance`}
                        onChange={(next) =>
                          void setRecords([
                            {
                              subjectId: slot.subject.id,
                              recordDate: date,
                              sessionIndex: slot.sessionIndex,
                              status: next
                            }
                          ])
                        }
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </section>
          {/* Without dates, every week on the timetable counts as a class week,
            which is exactly how a finished semester kept filling this list. */}
          {promptForDates ? (
            <Link
              to={ADD_TERM_PATH}
              className="mt-4 flex items-center gap-3.5 pixel-card bg-violet-wash text-ink p-4 pr-3 active:opacity-70"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center bg-violet text-night">
                <CalendarRange size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-bold tracking-[-0.01em]">Add your semester dates</span>
                <span className="mt-0.5 block text-[0.8rem] leading-snug text-ink-muted">
                  So breaks and the end of term stop showing classes
                </span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-violet-deep" />
            </Link>
          ) : null}

          {below.length > 0 ? (
            <div className="mt-2.5 pixel-panel bg-[#ffbea7] px-4 py-3 text-ink md:px-6 md:py-4 lg:mt-4">
              <h2 className="poster flex items-center gap-2 border-b border-ink/25 pb-2 text-[1.7rem]">
                <TriangleAlert size={23} /> Needs attention
              </h2>
              {below.map(({ item: subject, stats }) => (
                <Link key={subject.id} to={`/subjects/${subject.id}`} className="block">
                  <DataRow className="pt-2 pb-0 hover:opacity-70">
                    <span aria-hidden className="h-10 w-1.5 shrink-0" style={{ backgroundColor: subject.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="[overflow-wrap:anywhere] text-[.96rem] font-extrabold tracking-[-0.025em]">
                        {subject.name}
                      </p>
                      <p className="mt-1 text-[0.8rem] font-semibold text-ink">
                        {stats.comeback === null
                          ? `${subject.targetPercentage}% unreachable`
                          : `Attend the next ${stats.comeback} ${stats.comeback === 1 ? 'class' : 'classes'}`}
                      </p>
                    </div>
                    <span className="figure text-[1.9rem] text-ink">
                      {stats.percentage}
                      <span className="text-[0.72em] font-normal">%</span>
                    </span>
                    <ArrowUpRight size={18} className="shrink-0 text-ink" />
                  </DataRow>
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <aside className="overview min-w-0 pixel-panel bg-violet px-4 py-3 text-ink lg:p-6">
          <Link
            to="/subjects"
            aria-label="At a glance, view standings"
            className="group flex items-center justify-between"
          >
            <h2 className="poster text-[clamp(1.7rem,7.4vw,2.25rem)]">At a glance</h2>
            <ArrowUpRight className="size-9 border-2 border-ink p-1.5 group-hover:bg-ink group-hover:text-violet" />
          </Link>
          <StatRow
            className="mt-1.5 pt-2 md:mt-4 md:pt-3"
            items={[
              lowest
                ? {
                    label: `Lowest · ${lowest.item.code || lowest.item.name}`,
                    value: lowest.stats.percentage === null ? '––' : String(lowest.stats.percentage),
                    suffix: '%',
                    note: `${lowest.stats.present}/${lowest.stats.total} · target ${lowest.target}%`,
                    tone: 'default'
                  }
                : { label: 'Lowest subject', value: '––', note: 'No classes yet', tone: 'muted' },
              {
                label: 'Least spare',
                value: leastSpare ? String(leastSpare.stats.bunkable) : '––',
                suffix: leastSpare?.stats.bunkable === 1 ? 'class' : 'classes',
                note: leastSpare
                  ? leastSpare.item.code || leastSpare.item.name
                  : lowest
                    ? 'None on target'
                    : 'No classes yet',
                tone: 'default'
              },
              {
                label: 'Below target',
                value: String(below.length),
                suffix: below.length === 1 ? 'subject' : 'subjects',
                tone: 'default'
              }
            ]}
          />

          {lowest && (
            <div className="mt-1 border-t border-ink/30 md:mt-4 md:space-y-3 md:pt-4">
              {active.map((subject) => {
                const stats = statsFor.get(subject.id)
                const percentage = stats?.percentage ?? null
                return (
                  <Link
                    key={subject.id}
                    to={`/subjects/${subject.id}`}
                    className="group relative grid min-h-11 items-center md:block"
                    title={`${subject.name} · target ${subject.targetPercentage}%`}
                  >
                    <div className="flex items-center justify-between gap-2 md:mb-2 md:items-baseline">
                      <span className="w-[25%] truncate text-[.8rem] font-bold group-hover:underline md:w-auto md:text-sm">
                        {subject.code || subject.name}
                      </span>
                      <span className="ml-auto shrink-0 text-[.68rem] font-semibold text-ink-muted md:text-xs">
                        Target {subject.targetPercentage}%
                      </span>
                      <span className="figure w-14 shrink-0 text-right text-[1.4rem] md:w-auto md:text-[1.6rem]">
                        {percentage === null ? '—' : `${percentage}%`}
                      </span>
                    </div>
                    <div className="absolute left-[26%] right-[8.65rem] h-2 bg-night/15 md:relative md:inset-auto">
                      <div className="bar-fill h-full bg-ink" style={{ width: `${percentage ?? 0}%` }} />
                      <span
                        aria-hidden
                        className="absolute -top-1 h-4 w-0.5 bg-white"
                        style={{ left: `${subject.targetPercentage}%` }}
                      />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </aside>
      </div>
    </>
  )
}

/**
 * The line above the date. On a day off it only says so; the card below says
 * why, and repeating the reason here just said it twice.
 */
function eyebrowFor(status: DayStatus, count: number): string {
  if (!hasClasses(status) && count === 0) return 'No classes today'
  return count === 0 ? 'Nothing scheduled' : `${count} ${count === 1 ? 'class' : 'classes'} today`
}

/** e.g. "Thursday 31 December", in the device's own date style. */
const longDay = (key: string) => `${formatWeekday(keyToDate(key))} ${formatDayMonth(keyToDate(key))}`

/**
 * Today, when the term calendar says there are no classes: says why, and when
 * they come back, instead of an empty list that looks like a fault.
 */
function NoClasses({ status }: { status: DayStatus }) {
  let icon: ReactNode = <CalendarCheck size={18} />
  let title = 'No classes today'
  let text = ''
  let action: ReactNode = null

  switch (status.kind) {
    case 'break': {
      const resume = shiftKey(status.pause.end, 1)
      icon = <Coffee size={18} />
      title = status.pause.label
      text =
        resume <= status.term.end
          ? `Classes resume ${longDay(resume)}.`
          : `It runs to the end of ${termName(status.term)}.`
      text += ' If a class does meet, mark it from the calendar.'
      break
    }
    case 'after':
      icon = <GraduationCap size={18} />
      title = 'Semester over'
      text = `${termName(status.previous)} ended on ${longDay(status.previous.end)}. Add the next semester's dates when you have them.`
      action = (
        <Link to={ADD_TERM_PATH} className="btn-primary">
          Add next semester
        </Link>
      )
      break
    case 'between':
      icon = <GraduationCap size={18} />
      title = 'Between semesters'
      text = `${termName(status.previous)} ended on ${longDay(status.previous.end)}. ${termName(status.next)} begins ${longDay(status.next.start)}.`
      break
    case 'before':
      icon = <CalendarClock size={18} />
      title = 'Semester not started'
      text = `${termName(status.next)} begins ${longDay(status.next.start)}.`
      break
  }

  return <Empty icon={icon} title={title} text={text} action={action} />
}

/**
 * The subject's own margin, beside each of today's classes: the figure that
 * actually answers "can I skip this one".
 */
function MarginNote({ stats }: { stats: AttendanceStats | undefined }) {
  if (!stats || stats.total === 0) return null

  if (stats.bunkable !== null) {
    return (
      <span className={stats.bunkable > 0 ? 'font-semibold text-lime-deep ' : undefined}>
        {` · ${stats.bunkable} spare`}
      </span>
    )
  }

  return (
    <span className="font-semibold text-coral-deep">
      {stats.comeback === null ? ' · unreachable' : ` · attend next ${stats.comeback}`}
    </span>
  )
}
