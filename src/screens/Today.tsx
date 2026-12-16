import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowUpRight,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  Check,
  CheckCheck,
  ChevronRight,
  Coffee,
  GraduationCap
} from '../components/Icons'
import { SubjectCode, abbreviation } from '../components/SubjectCode'
import { Empty } from '../components/Empty'
import { CalendarRunner } from '../components/Artwork'
import { Odometer } from '../components/Odometer'
import { SemesterStrip } from '../components/SemesterStrip'
import { TabButton } from '../components/Panel'
import { StatusControl } from '../components/StatusControl'
import { VerdictChip } from '../components/Verdict'
import { cn } from '../lib/cn'
import { daysBetween, formatDayMonth, formatWeekday, keyToDate, shiftKey } from '../lib/date'
import { percentageIfMissed, type Verdict } from '../lib/forecast'
import { sessionsForDate } from '../lib/schedule'
import { useStore } from '../lib/store'
import { ADD_TERM_PATH, dayStatus, hasClasses, termName, type DayStatus } from '../lib/term'
import { compareOutlooks, useOutlooks, type SubjectOutlook } from '../lib/useOutlooks'
import { SUBJECT_TYPE_LABELS, STATUS_LABELS, type AttendanceRecord, type Term } from '../types'

const NO_TERMS: Term[] = []

/*
  The answer rolls in on the first visit of a session only. Today is opened
  and returned to many times a day; a count-up every time would turn the one
  piece of theatre into a wait.
*/
let answeredThisSession = false

/*
  Today answers one question first: can I skip today? Students open the app in
  the morning with that question, not with "what is my percentage", so the
  answer leads and the evidence follows.

  Every figure is per subject. Colleges hold each subject to its own target,
  so a pooled percentage, or skips summed across subjects, would promise
  absences no single subject can afford.
*/
export function Today() {
  const { records, profile, setRecords } = useStore()
  const { list, byId, term, today: date } = useOutlooks()
  const terms = profile?.terms ?? NO_TERMS

  const active = useMemo(() => list.filter((entry) => !entry.subject.isArchived), [list])
  const status = useMemo(() => dayStatus(terms, date), [terms, date])
  const teaching = hasClasses(status)

  const sessions = useMemo(
    () =>
      sessionsForDate(
        active.map((entry) => entry.subject),
        records,
        date,
        teaching
      ),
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

  const markRest = () =>
    void setRecords(
      unmarked.map((slot) => ({
        subjectId: slot.subject.id,
        recordDate: date,
        sessionIndex: slot.sessionIndex,
        status: 'present' as const
      }))
    )

  // The subjects still to decide on today, once each, whatever their sessions.
  const pending = [...new Set(unmarked.map((slot) => slot.subject.id))]
    .map((id) => byId.get(id))
    .filter((entry): entry is SubjectOutlook => Boolean(entry))

  const day = keyToDate(date)
  const title =
    sessions.length === 0 ? 'No classes today' : pending.length === 0 ? 'All checked in' : 'Can I skip today?'
  const standing = [...active].sort(compareOutlooks)
  const promptForDates = status.kind === 'unset' && active.length > 0

  return (
    <>
      <header className="grid grid-cols-[1fr_auto] items-end gap-x-3 px-1 pt-2 pb-5 md:px-0 md:pt-1 md:pb-8">
        <div className="min-w-0">
          <p className="text-[0.85rem] font-semibold text-snow-muted md:text-base">
            {formatWeekday(day)} {formatDayMonth(day)}
            <TermProgress term={term} today={date} status={status} />
          </p>
          <h1 className="poster mt-2 text-[clamp(2.2rem,9.5vw,4.25rem)]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={title}
                className="block"
                initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.15 } }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              >
                {title}
              </motion.span>
            </AnimatePresence>
          </h1>
        </div>
        <CalendarRunner className="mb-1 w-[5.5rem] shrink-0 md:w-36" />

        {pending.length > 0 ? (
          <Answer pending={pending} />
        ) : sessions.length > 0 ? (
          <p className="col-span-2 mt-3 text-[1rem] font-semibold text-snow-muted md:text-lg">
            {checkedInLine(sessions.length, marked)}
          </p>
        ) : null}
      </header>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[1.08fr_1fr] lg:gap-5">
        {/* The check-in: the one surface on this screen that is acted on, so
            the one surface in paper. */}
        <section aria-labelledby="checkin" className="paper pixel-panel px-4 pt-3 pb-4 lg:px-6 lg:pt-5 lg:pb-6">
          <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line pb-2.5">
            <h2 id="checkin" className="poster text-[1.35rem] md:text-[1.6rem]">
              Check in
            </h2>
            {unmarked.length > 1 ? (
              <TabButton label="Mark the rest present" onClick={markRest} wide>
                <CheckCheck size={16} />
                All present
              </TabButton>
            ) : unmarked.length === 0 && sessions.length > 0 ? (
              <span className="check-complete chip bg-lime text-ink">
                <Check size={12} className="mr-1" />
                Complete
              </span>
            ) : null}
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
                    ? 'Add your subjects and the days they meet, and this is where each day starts.'
                    : 'A free day. Past classes can still be filled in from the calendar.'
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
            <ul>
              {sessions.map((slot) => {
                const record = marked.get(`${slot.subject.id}|${slot.sessionIndex}`)
                const entry = byId.get(slot.subject.id)
                return (
                  <li
                    key={`${slot.subject.id}-${slot.sessionIndex}`}
                    className="slot border-b border-line py-3.5 last:border-0 last:pb-0"
                  >
                    <Link
                      to={`/subjects/${slot.subject.id}`}
                      className="group flex items-center gap-3"
                    >
                      <span
                        className="@container grid h-10 w-[3.65rem] shrink-0 place-items-center p-1.5 text-ink sm:w-[4.5rem]"
                        style={{ backgroundColor: `color-mix(in srgb, ${slot.subject.color} 24%, white)` }}
                      >
                        <SubjectCode label={abbreviation(slot.subject)} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[.95rem] leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere] group-hover:underline md:text-[1.05rem]">
                          {slot.subject.name}
                        </span>
                        <span className="mt-1 block text-[0.78rem] leading-snug text-ink-muted [overflow-wrap:anywhere]">
                          {slot.subject.code && <span className="sr-only">{slot.subject.code} · </span>}
                          {SUBJECT_TYPE_LABELS[slot.subject.subjectType]}
                          {slot.sessionIndex > 1 ? `, session ${slot.sessionIndex}` : ''}
                          {entry ? <Consequence entry={entry} record={record} /> : null}
                        </span>
                      </span>
                      {entry ? <VerdictChip verdict={entry.verdict} surface="paper" /> : null}
                    </Link>
                    <div className="mt-3">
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
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="semester" className="min-w-0">
          <div className="flex min-h-11 items-end justify-between gap-3 px-1 pb-2.5 md:px-0">
            <h2 id="semester" className="poster text-[1.35rem] md:text-[1.6rem]">
              Your semester
            </h2>
            {term ? (
              <span className="pb-0.5 text-[0.8rem] font-semibold text-snow-muted">
                Ends {formatDayMonth(keyToDate(term.end))}
              </span>
            ) : null}
          </div>

          {/* Without dates, every week on the timetable counts as a class week,
              and there is no end to count the classes left against. */}
          {promptForDates ? (
            <Link
              to={ADD_TERM_PATH}
              className="mb-2.5 flex items-center gap-3.5 pixel-card bg-violet p-4 pr-3 text-ink hover:brightness-105"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center bg-ink text-violet">
                <CalendarRange size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[0.95rem] font-extrabold tracking-[-0.01em]">
                  Add your semester dates
                </span>
                <span className="mt-0.5 block text-[0.8rem] leading-snug font-medium text-ink/75">
                  To see how many classes are left, and how many of them you can miss
                </span>
              </span>
              <ChevronRight size={18} className="shrink-0" />
            </Link>
          ) : null}

          {standing.length === 0 ? (
            <p className="pixel-card bg-night-raised px-4 py-5 text-[0.9rem] text-snow-muted">
              Subjects you add appear here, worst first, with how many classes each has left.
            </p>
          ) : (
            <ul className="space-y-2">
              {standing.map((entry, index) => (
                <motion.li
                  key={entry.subject.id}
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    opacity: { duration: 0.3, delay: Math.min(index, 5) * 0.05 },
                    y: { type: 'spring', duration: 0.45, bounce: 0, delay: Math.min(index, 5) * 0.05 },
                    layout: { type: 'spring', duration: 0.45, bounce: 0 }
                  }}
                >
                  <StandingRow entry={entry} />
                </motion.li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

/* -------------------------------------------------------------------------- */

const SAFE: Verdict[] = ['safe', 'last']

/**
 * The answer, in one figure: how many of the classes still to decide today can
 * be missed. The sentence under it names the ones that cannot, and why.
 */
function Answer({ pending }: { pending: SubjectOutlook[] }) {
  const [rollIn] = useState(() => !answeredThisSession)
  useEffect(() => {
    answeredThisSession = true
  }, [])

  const safe = pending.filter((entry) => SAFE.includes(entry.verdict))
  const unsafe = pending.filter((entry) => !SAFE.includes(entry.verdict))
  const lastSkips = safe.filter((entry) => entry.verdict === 'last')
  const all = safe.length === pending.length
  const none = safe.length === 0

  const name = (entry: SubjectOutlook) => entry.subject.code || entry.subject.name
  const reasons = [
    ...unsafe.slice(0, 2).map((entry) => reasonFor(entry)),
    ...lastSkips.slice(0, 1).map((entry) => `${name(entry)} is down to its last skip.`)
  ]

  return (
    <div className="col-span-2 mt-4 flex items-center gap-4 md:mt-5 md:gap-6">
      <p
        className={cn(
          'figure flex shrink-0 items-baseline text-[clamp(4.2rem,20vw,6.5rem)] transition-colors duration-300',
          all ? 'text-lime' : none ? 'text-coral' : 'text-amber'
        )}
      >
        <Odometer value={String(safe.length)} rollIn={rollIn} />
        <span className="text-[0.55em] text-snow-faint">/{pending.length}</span>
      </p>
      <div className="min-w-0">
        <p className="text-[1.05rem] leading-tight font-extrabold tracking-[-0.02em] md:text-[1.35rem]">
          {none
            ? pending.length === 1
              ? 'Not this one.'
              : 'Not today. Every class counts.'
            : all
              ? pending.length === 1
                ? 'Yes, it is safe to skip.'
                : `Yes, ${pending.length === 2 ? 'both are' : 'all are'} safe to skip.`
              : `${safe.length} of ${pending.length} ${pending.length === 1 ? 'class is' : 'classes are'} safe to skip.`}
        </p>
        {reasons.length > 0 ? (
          <p className="mt-1.5 text-[0.85rem] leading-snug text-snow-muted md:text-[0.95rem]">{reasons.join(' ')}</p>
        ) : null}
      </div>
    </div>
  )
}

function reasonFor({ subject, stats, outlook, verdict }: SubjectOutlook): string {
  const name = subject.code || subject.name
  if (verdict === 'lost') return `${name} can no longer reach ${subject.targetPercentage}%.`
  if (outlook && outlook.canSkip === 0) {
    return outlook.remaining === 1
      ? `${name} needs its last class.`
      : `${name} needs all ${outlook.remaining} classes left.`
  }
  if (stats.comeback) {
    return `${name} needs the next ${stats.comeback} ${stats.comeback === 1 ? 'class' : 'classes'}.`
  }
  return `${name} is exactly on ${subject.targetPercentage}%.`
}

/**
 * What skipping this class would do, next to the class itself: the figure
 * that turns "can I skip this one" from a guess into a decision.
 */
function Consequence({ entry, record }: { entry: SubjectOutlook; record?: AttendanceRecord }) {
  const { stats, outlook } = entry

  if (record) {
    return <span className="font-semibold text-ink"> · Marked {STATUS_LABELS[record.status].toLowerCase()}</span>
  }
  if (stats.total === 0 && !outlook) return null

  const skips = outlook ? outlook.canSkip : stats.bunkable
  const after = percentageIfMissed(stats)

  return (
    <>
      <span className="text-ink-muted"> · </span>
      {skips === null ? (
        <span className="font-semibold text-coral-deep">
          {stats.comeback ? `attend next ${stats.comeback}` : 'target out of reach'}
        </span>
      ) : skips === 0 ? (
        <span className="font-semibold text-coral-deep">miss it and you drop to {after}%</span>
      ) : (
        <span className={cn('font-semibold', skips === 1 ? 'text-amber-deep' : 'text-lime-deep')}>
          {outlook ? `can skip ${skips} of ${outlook.remaining} left` : `${skips} spare`}
        </span>
      )}
    </>
  )
}

/** A subject's place in the semester: where it stands and what it has left. */
function StandingRow({ entry }: { entry: SubjectOutlook }) {
  const { subject, stats, outlook, records } = entry
  const below = stats.bunkable === null && stats.total > 0
  const target = subject.targetPercentage

  return (
    <Link
      to={`/subjects/${subject.id}`}
      className="group block pixel-card bg-night-raised px-4 py-3.5 transition-[background-color] duration-150 hover:bg-[#232324] md:px-5"
    >
      <div className="flex items-center gap-3">
        <span aria-hidden className="size-2.5 shrink-0" style={{ backgroundColor: subject.color }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.98rem] font-extrabold tracking-[-0.02em]">
            {subject.code || subject.name}
          </span>
          {subject.code ? (
            <span className="block truncate text-[0.75rem] text-snow-faint">{subject.name}</span>
          ) : null}
        </span>
        <span
          className={cn(
            'figure flex items-baseline text-[2.1rem]',
            stats.total === 0 ? 'text-snow-faint' : below ? 'text-coral' : 'text-snow'
          )}
        >
          <Odometer value={stats.percentage === null ? '–' : String(stats.percentage)} />
          <span className="ml-0.5 text-[0.5em]">%</span>
        </span>
        <ArrowUpRight size={16} className="shrink-0 text-snow-faint transition-colors group-hover:text-snow" />
      </div>

      <SemesterStrip records={records} outlook={outlook} size="sm" limit={48} className="mt-3" />

      <p className="mt-2.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.76rem] font-semibold text-snow-muted">
        {outlook ? (
          <>
            <span>
              <span className="text-snow tabular-nums">{outlook.remaining}</span> left
            </span>
            {outlook.canSkip === null ? (
              <span className="text-coral">{target}% out of reach</span>
            ) : (
              <>
                <span>
                  <span className={cn('tabular-nums', outlook.canSkip > 0 ? 'text-lime' : 'text-coral')}>
                    {outlook.canSkip}
                  </span>{' '}
                  can skip
                </span>
                <span>
                  <span className="text-snow tabular-nums">{outlook.mustAttend}</span> must attend
                </span>
              </>
            )}
          </>
        ) : stats.total === 0 ? (
          <span>No classes marked yet</span>
        ) : stats.bunkable !== null ? (
          <span>
            <span className="text-lime tabular-nums">{stats.bunkable}</span> spare right now
          </span>
        ) : stats.comeback !== null ? (
          <span className="text-coral">Attend next {stats.comeback}</span>
        ) : (
          <span className="text-coral">{target}% out of reach</span>
        )}
        <span className="ml-auto text-snow-faint">Target {target}%</span>
      </p>
    </Link>
  )
}

function checkedInLine(count: number, marked: Map<string, AttendanceRecord>): string {
  const tally = { present: 0, absent: 0, off: 0 }
  for (const record of marked.values()) {
    if (record.status === 'present') tally.present += 1
    else if (record.status === 'absent') tally.absent += 1
    else tally.off += 1
  }
  const parts = [
    tally.present ? `${tally.present} attended` : null,
    tally.absent ? `${tally.absent} missed` : null,
    tally.off ? `${tally.off} off` : null
  ].filter(Boolean)
  return `${count} ${count === 1 ? 'class' : 'classes'} today: ${parts.join(', ')}. See you tomorrow.`
}

/** "Week 10 of 16", when a semester is running, after the date. */
function TermProgress({ term, today, status }: { term: Term | null; today: string; status: DayStatus }) {
  if (!term || (status.kind !== 'class' && status.kind !== 'break')) return null
  const week = Math.floor(daysBetween(term.start, today) / 7) + 1
  const weeks = Math.ceil((daysBetween(term.start, term.end) + 1) / 7)
  return <span className="text-snow-faint">{`, week ${Math.min(week, weeks)} of ${weeks}`}</span>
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
