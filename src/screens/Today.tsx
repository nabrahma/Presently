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
  Sparkles,
  TrendingUp
} from 'lucide-react'
import { Empty } from '../components/Empty'
import { Hero } from '../components/Hero'
import { DataRow, Paper, SectionHead, StatRow, TabButton } from '../components/Panel'
import { Stamp, type StampTone } from '../components/Stamp'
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
  const stamp = dayStamp(status, below.length, Boolean(lowest))
  const promptForDates = status.kind === 'unset' && active.length > 0

  return (
    <>
      <div className="px-2 md:px-0">
        <Hero
          title={`${weekday} ${dayMonth}`}
          lines={[{ text: weekday }, { text: dayMonth, light: true }]}
          eyebrow={eyebrowFor(status, sessions.length)}
          aside={<Stamp text={stamp.text} icon={stamp.icon} tone={stamp.tone} size={92} />}
          max={4}
        >
          {/*
            The subject closest to (or furthest below) its own target leads.
            That one subject, not an average, decides whether someone is safe.
          */}
          <StatRow
            surface="night"
            className="mt-7"
            items={[
              lowest
                ? {
                    label: `Lowest · ${lowest.item.code || lowest.item.name}`,
                    value: lowest.stats.percentage === null ? '––' : String(lowest.stats.percentage),
                    suffix: '%',
                    note: `${lowest.stats.present}/${lowest.stats.total} · target ${lowest.target}%`,
                    tone: lowest.stats.bunkable === null ? 'bad' : 'default'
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
                tone: leastSpare && leastSpare.stats.bunkable ? 'good' : 'muted'
              },
              {
                label: 'Below target',
                value: String(below.length),
                suffix: below.length === 1 ? 'subject' : 'subjects',
                tone: below.length > 0 ? 'bad' : 'muted'
              }
            ]}
          />
        </Hero>
      </div>

      <Paper
        tab={
          unmarked.length > 0 ? (
            <TabButton label="Mark the rest present" onClick={markRest} wide>
              <CheckCheck size={16} strokeWidth={2.4} />
              All present
            </TabButton>
          ) : undefined
        }
      >
        {/* Without dates, every week on the timetable counts as a class week,
            which is exactly how a finished semester kept filling this list. */}
        {promptForDates ? (
          <Link
            to={ADD_TERM_PATH}
            className="mb-6 flex items-center gap-3.5 rounded-card bg-violet-wash p-4 pr-3 active:opacity-70"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-violet text-night">
              <CalendarRange size={18} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.95rem] font-bold tracking-[-0.01em]">Add your semester dates</span>
              <span className="mt-0.5 block text-[0.8rem] leading-snug text-ink-muted italic">
                So breaks and the end of term stop showing classes
              </span>
            </span>
            <ChevronRight size={18} className="shrink-0 text-violet-deep" />
          </Link>
        ) : null}

        <SectionHead
          className={unmarked.length > 0 ? 'pr-36' : undefined}
          label={`Today · ${sessions.length} ${sessions.length === 1 ? 'class' : 'classes'}`}
          action={
            unmarked.length === 0 && sessions.length > 0 ? (
              <span className="chip bg-lime-wash text-lime-deep">
                <Check size={12} strokeWidth={3} className="mr-1" />
                Complete
              </span>
            ) : null
          }
        />

        {sessions.length === 0 && !teaching ? (
          <div className="mt-4">
            <NoClasses status={status} />
          </div>
        ) : sessions.length === 0 ? (
          <div className="mt-4">
            <Empty
              icon={<CalendarCheck size={18} strokeWidth={2} />}
              title={active.length === 0 ? 'No subjects yet' : 'Nothing scheduled'}
              text={
                active.length === 0
                  ? 'Add your subjects and the days they meet to start tracking.'
                  : 'A clear day. Anything unexpected can be added from the calendar.'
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
                <DataRow key={`${slot.subject.id}-${slot.sessionIndex}`} className="py-4">
                  <span
                    aria-hidden
                    className="h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slot.subject.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[1.05rem] font-extrabold tracking-[-0.025em]">
                      {slot.subject.code || slot.subject.name}
                    </p>
                    <p className="mt-1 truncate text-[0.8rem] text-ink-muted italic">
                      {SUBJECT_TYPE_LABELS[slot.subject.subjectType]}
                      {slot.sessionIndex > 1 ? ` · S${slot.sessionIndex}` : ''}
                      <MarginNote stats={statsFor.get(slot.subject.id)} />
                    </p>
                  </div>
                  <StatusControl
                    compact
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
                </DataRow>
              )
            })}
          </div>
        )}

        {below.length > 0 ? (
          <div className="mt-9">
            <SectionHead label="Needs attention" />
            {below.map(({ item: subject, stats }) => (
              <Link key={subject.id} to={`/subjects/${subject.id}`} className="block">
                <DataRow className="hover-row rounded-2xl md:px-2">
                  <span
                    aria-hidden
                    className="h-10 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subject.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[1.02rem] font-extrabold tracking-[-0.025em]">
                      {subject.code || subject.name}
                    </p>
                    <p className="mt-1 text-[0.8rem] font-semibold text-coral-deep">
                      {stats.comeback === null
                        ? `${subject.targetPercentage}% unreachable`
                        : `Attend next ${stats.comeback}`}
                    </p>
                  </div>
                  <span className="figure text-[1.5rem] text-coral-deep">
                    {stats.percentage}
                    <span className="text-[0.5em] font-normal italic">%</span>
                  </span>
                  <ArrowUpRight size={18} className="shrink-0 text-ink-faint" />
                </DataRow>
              </Link>
            ))}
          </div>
        ) : null}
      </Paper>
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

/** The stamp that sums up the day: on target, catching up, or a day off. */
function dayStamp(
  status: DayStatus,
  belowCount: number,
  hasData: boolean
): { text: string; tone: StampTone; icon: ReactNode } {
  const size = 20
  if (status.kind === 'break') return { text: 'Break', tone: 'violet', icon: <Coffee size={size} strokeWidth={2} /> }
  if (!hasClasses(status)) {
    return { text: 'Off term', tone: 'violet', icon: <GraduationCap size={size} strokeWidth={2} /> }
  }
  if (!hasData) return { text: 'Presently', tone: 'violet', icon: <Sparkles size={size} strokeWidth={2} /> }
  if (belowCount > 0) {
    return { text: 'Catch up', tone: 'coral', icon: <TrendingUp size={size} strokeWidth={2.2} /> }
  }
  return { text: 'On target', tone: 'lime', icon: <Check size={size} strokeWidth={2.6} /> }
}

/** e.g. "Thursday 31 December", in the device's own date style. */
const longDay = (key: string) => `${formatWeekday(keyToDate(key))} ${formatDayMonth(keyToDate(key))}`

/**
 * Today, when the term calendar says there are no classes: says why, and when
 * they come back, instead of an empty list that looks like a fault.
 */
function NoClasses({ status }: { status: DayStatus }) {
  let icon: ReactNode = <CalendarCheck size={18} strokeWidth={2} />
  let title = 'No classes today'
  let text = ''
  let action: ReactNode = null

  switch (status.kind) {
    case 'break': {
      const resume = shiftKey(status.pause.end, 1)
      icon = <Coffee size={18} strokeWidth={2} />
      title = status.pause.label
      text =
        resume <= status.term.end
          ? `Classes resume ${longDay(resume)}.`
          : `It runs to the end of ${termName(status.term)}.`
      text += ' If a class does meet, mark it from the calendar.'
      break
    }
    case 'after':
      icon = <GraduationCap size={18} strokeWidth={2} />
      title = 'Semester over'
      text = `${termName(status.previous)} ended on ${longDay(status.previous.end)}. Add the next semester's dates when you have them.`
      action = (
        <Link to={ADD_TERM_PATH} className="btn-primary">
          Add next semester
        </Link>
      )
      break
    case 'between':
      icon = <GraduationCap size={18} strokeWidth={2} />
      title = 'Between semesters'
      text = `${termName(status.previous)} ended on ${longDay(status.previous.end)}. ${termName(status.next)} begins ${longDay(status.next.start)}.`
      break
    case 'before':
      icon = <CalendarClock size={18} strokeWidth={2} />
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
      <span className={stats.bunkable > 0 ? 'font-semibold text-lime-deep not-italic' : undefined}>
        {` · ${stats.bunkable} spare`}
      </span>
    )
  }

  return (
    <span className="font-semibold text-coral-deep not-italic">
      {stats.comeback === null ? ' · unreachable' : ` · attend next ${stats.comeback}`}
    </span>
  )
}
