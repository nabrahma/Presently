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
  Coffee,
  GraduationCap
} from '../components/Icons'
import { Empty } from '../components/Empty'
import { SemesterGarden } from '../components/SemesterGarden'
import { Odometer } from '../components/Odometer'
import { RouteBullet, RouteLine } from '../components/Route'
import { StatusControl } from '../components/StatusControl'
import { VerdictChip, VerdictPair, VERDICT_LABEL } from '../components/Verdict'
import { DotMatrix, Halftone, PixelGlyph } from '../components/Pixel'
import { cn } from '../lib/cn'
import { daysBetween, formatDayMonth, formatWeekday, keyToDate, shiftKey } from '../lib/date'
import { percentageIfMissed, skipRoom, skipsAllowed, verdictFor, type Verdict } from '../lib/forecast'
import { attendanceStats } from '../lib/attendanceMath'
import { sessionsForDate } from '../lib/schedule'
import { useStore } from '../lib/store'
import { ADD_TERM_PATH, dayStatus, hasClasses, termName, type DayStatus } from '../lib/term'
import { compareOutlooks, useOutlooks, type SubjectOutlook } from '../lib/useOutlooks'
import { SUBJECT_TYPE_LABELS, STATUS_LABELS, type AttendanceRecord, type Term } from '../types'

const NO_TERMS: Term[] = []

/*
  The figures roll in and the routes draw themselves on the first visit of a
  session only. Today is opened and returned to many times a day; theatre on
  every visit would turn into a wait.
*/
let shownThisSession = false

/*
  Today answers one question first: can I skip today? Students open the app in
  the morning with that question, not with "what is my percentage", so the
  answer leads and the evidence follows.

  On a desktop the whole screen fits the window: the question and the
  check-in on the left, the semester on the right, nothing below the fold.
  Every figure is per subject: colleges hold each subject to its own target,
  so a pooled percentage, or skips summed across subjects, would promise
  absences no single subject can afford.
*/
export function Today() {
  const { records, profile, setRecords } = useStore()
  const { list, byId, term, today: date } = useOutlooks()
  const terms = profile?.terms ?? NO_TERMS
  const [entrance] = useState(() => !shownThisSession)
  useEffect(() => {
    shownThisSession = true
  }, [])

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
  const [first, second] =
    sessions.length === 0
      ? ['No classes', 'today']
      : pending.length === 0
        ? ['All', 'checked in']
        : ['Can I skip', 'today?']
  const standing = [...active].sort(compareOutlooks)
  const promptForDates = status.kind === 'unset' && active.length > 0

  return (
    <div className="flex flex-1 flex-col gap-3 lg:grid lg:min-h-[40rem] lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:gap-4">
      {/* ------------------------------------------------ the question */}
      {/* On a phone the two columns dissolve, so the blocks can be read in
          order of importance: question, check-in, semester, then the rest. */}
      <div className="contents lg:col-span-5 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-4">
        <header className="relative order-1 px-1 pt-2 lg:order-none lg:px-1 lg:pt-1">
          <p className="mono-label pt-1 text-snow-muted">
            {formatWeekday(day).slice(0, 3)} {formatDayMonth(day)}
            <TermProgress term={term} today={date} status={status} />
          </p>
          <h1 className="poster mt-1 text-[clamp(2.5rem,10vw,4rem)] lg:text-[clamp(2.75rem,3.4vw,3.75rem)]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={first + second}
                className="block"
                initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(4px)', transition: { duration: 0.15 } }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              >
                {first} <span className="block text-snow-faint">{second}</span>
              </motion.span>
            </AnimatePresence>
          </h1>

          {pending.length > 0 ? (
            <Answer pending={pending} rollIn={entrance} />
          ) : sessions.length > 0 ? (
            <p className="mt-4 text-[1rem] font-medium text-snow-muted md:text-[1.125rem]">
              {checkedInLine(sessions.length, marked)}
            </p>
          ) : null}
        </header>

        {/* The check-in: the one surface acted on, so the one on paper. */}
        <section
          aria-labelledby="checkin"
          className="paper panel order-2 flex flex-col px-4 pt-4 pb-4 md:px-6 md:pt-5 lg:order-none lg:max-h-[62%] lg:min-h-0 lg:shrink"
        >
          <div className="flex min-h-11 items-center justify-between gap-2 border-b border-line pb-3">
            <h2 id="checkin" className="poster text-[1.375rem] md:text-[1.5rem]">
              Check in
              <span className="ml-2 font-mono text-[0.75rem] font-medium tracking-normal text-ink-faint uppercase">
                {sessions.length} {sessions.length === 1 ? 'class' : 'classes'}
              </span>
            </h2>
            {unmarked.length > 1 ? (
              <button
                type="button"
                onClick={markRest}
                title="Mark the rest present"
                className="btn-primary h-10 px-4 text-[0.875rem]"
              >
                <CheckCheck size={16} />
                All present
              </button>
            ) : unmarked.length === 0 && sessions.length > 0 ? (
              <span className="check-complete chip h-8 bg-lime px-3 text-[0.8125rem] text-night">
                <Check size={13} className="mr-1" />
                Complete
              </span>
            ) : null}
          </div>

          <div className="scroll-region -mx-1 min-h-0 flex-1 px-1">
            {sessions.length === 0 && !teaching ? (
              <div className="mt-4">
                <NoClasses status={status} />
              </div>
            ) : sessions.length === 0 ? (
              <div className="mt-4">
                <Empty
                  icon={<CalendarCheck size={18} />}
                  art={<PixelGlyph name={active.length === 0 ? 'sprout' : 'moon'} />}
                  title={active.length === 0 ? 'No subjects yet' : 'Nothing scheduled'}
                  text={
                    active.length === 0
                      ? 'Add a subject and your day starts here.'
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
                      className="slot border-b border-line py-4 last:border-0 last:pb-1"
                    >
                      <Link to={`/subjects/${slot.subject.id}`} className="group flex items-center gap-3">
                        <RouteBullet subject={slot.subject} size="md" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[1rem] leading-tight font-bold tracking-[-0.02em] [overflow-wrap:anywhere] group-hover:underline md:text-[1.125rem]">
                            {slot.subject.name}
                          </span>
                          <span className="mt-1 block text-[0.8125rem] leading-snug text-ink-muted [overflow-wrap:anywhere]">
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
          </div>
        </section>

        <ComingUp today={date} terms={terms} subjects={active} records={records} />
      </div>

      {/* ------------------------------------------------ the evidence */}
      <div className="contents lg:col-span-7 lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-4">
        <section
          aria-labelledby="semester"
          className="panel order-3 flex flex-col bg-night-raised px-4 pt-4 pb-2 md:px-6 md:pt-5 lg:order-none lg:min-h-0 lg:flex-1"
        >
          <div className="flex items-end justify-between gap-3 border-b border-night-line pb-3">
            <h2 id="semester" className="poster text-[1.375rem] md:text-[1.5rem]">
              Your semester
            </h2>
            {term ? (
              <span className="mono-label pb-1 text-snow-faint">Ends {formatDayMonth(keyToDate(term.end))}</span>
            ) : null}
          </div>

          <div className="scroll-region -mx-1 min-h-0 flex-1 px-1">
            {/* Without dates there is no end to count the classes left against. */}
            {promptForDates ? (
              <Link
                to={ADD_TERM_PATH}
                className="tile mt-3 flex items-center gap-3.5 bg-violet p-3.5 pr-4 text-ink transition-[filter] hover:brightness-105"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-violet">
                  <CalendarRange size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[1rem] font-bold tracking-[-0.01em]">Add your semester dates</span>
                  <span className="mt-0.5 block text-[0.8125rem] leading-snug text-ink/75">
                    To see how many classes are left, and how many of them you can miss
                  </span>
                </span>
                <ArrowUpRight size={18} className="shrink-0" />
              </Link>
            ) : null}

            {standing.length === 0 ? (
              <div>
                <p className="pt-4 text-[0.875rem] text-snow-muted">
                  Your subjects appear here, the one that needs you most first.
                </p>
                {/* What a subject will look like, faded, so the space shows its purpose. */}
                <div inert className="pointer-events-none mt-2 opacity-45 select-none">
                  <p className="mono-label pt-3 text-snow-faint">Preview</p>
                  {EXAMPLES.map((entry) => (
                    <div key={entry.subject.id} className="border-b border-night-line last:border-0">
                      <StandingRow entry={entry} draw={entrance} delay={0} />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <ul>
                {standing.map((entry, index) => (
                  <motion.li
                    key={entry.subject.id}
                    layout="position"
                    transition={{ layout: { type: 'spring', duration: 0.45, bounce: 0 } }}
                    className="border-b border-night-line last:border-0"
                  >
                    <StandingRow entry={entry} draw={entrance} delay={index * 90} />
                  </motion.li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <SemesterGarden
          terms={terms}
          records={records}
          subjects={active.map((entry) => entry.subject)}
          today={date}
          className="order-5 lg:order-none lg:h-[17.5rem] lg:shrink-0"
        />
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

/* Two made-up subjects for an empty account: one with room, one without. */
const EXAMPLES: SubjectOutlook[] = [
  example('example-a', 'Data Structures', 'DSA', '#4f8bff', 14, 2, 26),
  example('example-b', 'Discrete Mathematics', 'DM', '#f59ad8', 9, 5, 14)
]

function example(id: string, name: string, code: string, color: string, present: number, absent: number, left: number) {
  const records: AttendanceRecord[] = Array.from({ length: present + absent }, (_, index) => ({
    id: `${id}-${index}`,
    subjectId: id,
    recordDate: `2026-01-${String(index + 1).padStart(2, '0')}`,
    sessionIndex: 1,
    status: index % Math.ceil((present + absent) / Math.max(1, absent)) === 2 && index < 40 ? 'absent' : 'present',
    createdAt: '',
    updatedAt: ''
  }))
  const subject = {
    id,
    name,
    code,
    color,
    subjectType: 'lecture' as const,
    targetPercentage: 75,
    isArchived: false,
    createdAt: '',
    schedule: [{ weekday: 1, sessionsPerDay: 1 }]
  }
  const stats = attendanceStats(records, 75)
  const canSkip = skipsAllowed(stats.present, stats.total, left, 75)
  const outlook = {
    term: { id: 'example', label: 'Example', start: '2026-01-01', end: '2026-04-30', breaks: [] },
    remaining: left,
    canSkip,
    mustAttend: canSkip === null ? left : left - canSkip,
    best: null,
    target: 75
  }
  return { subject, records, stats, outlook, verdict: verdictFor(stats, outlook) }
}

const SAFE: Verdict[] = ['safe', 'last']
const TONE_TEXT = { lime: 'text-lime', coral: 'text-coral', amber: 'text-amber' } as const
const VERDICT_DOT: Record<Verdict, string> = {
  safe: 'bg-lime',
  last: 'bg-amber',
  no: 'bg-coral',
  lost: 'bg-coral',
  unknown: 'bg-snow-faint'
}

/**
 * The answer, in one figure: how many of the classes still to decide today can
 * be missed. The sentence beside it names the ones that cannot, and why.
 */
function Answer({ pending, rollIn }: { pending: SubjectOutlook[]; rollIn: boolean }) {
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

  const tone = all ? 'lime' : none ? 'coral' : 'amber'

  // When everything can go, say what is left after going: the tightest one.
  if (reasons.length === 0 && safe.length > 0) {
    const tightest = [...safe].sort((x, y) => (skipRoom(x.stats, x.outlook) ?? 0) - (skipRoom(y.stats, y.outlook) ?? 0))[0]
    const after = Math.max(0, (skipRoom(tightest.stats, tightest.outlook) ?? 1) - 1)
    reasons.push(
      after === 0
        ? `Skipping would use ${name(tightest)}'s last skip.`
        : `You'd still have ${after} ${after === 1 ? 'skip' : 'skips'} to spare in ${name(tightest)}.`
    )
  }

  return (
    <div
      className="panel grain relative isolate mt-4 flex items-center gap-4 overflow-hidden border border-night-line bg-night-raised px-4 py-4 md:gap-6 md:px-5"
    >
      <Halftone
        color={`color-mix(in srgb, var(--color-${tone}) 45%, transparent)`}
        alive
        className="right-[62%]"
        style={{ '--hx': '20%', '--hy': '78%' } as React.CSSProperties}
      />
      {/* The answer on an LED panel: the one figure on the screen in pixels. */}
      <p className={cn('relative shrink-0 transition-colors duration-300', TONE_TEXT[tone])}>
        <DotMatrix
          value={`${safe.length}/${pending.length}`}
          className="h-[4.2rem] md:h-[4.6rem]"
        />
      </p>
      <div className="relative min-w-0 flex-1">
        <p className="text-[1.125rem] leading-tight font-bold tracking-[-0.02em] md:text-[1.375rem]">
          {none
            ? pending.length === 1
              ? 'Not this one.'
              : 'Not today. Every class counts.'
            : all
              ? pending.length === 1
                ? 'Yes, you can skip it.'
                : `Yes, you can skip ${pending.length === 2 ? 'both' : `all ${pending.length}`}.`
              : `${safe.length} of ${pending.length} classes are safe to skip.`}
        </p>
        <p className="mt-1.5 text-[0.875rem] leading-snug text-snow-muted">{reasons.join(' ')}</p>
        {/* Today's classes, each with its own light: the answer, itemised. */}
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {pending.map((entry) => (
            <li
              key={entry.subject.id}
              className="flex h-8 items-center gap-1.5 rounded-full bg-night-high py-1 pr-3 pl-1 text-[0.8125rem] font-semibold"
            >
              <RouteBullet subject={entry.subject} size="sm" className="size-6" />
              {entry.subject.code || entry.subject.name}
              <span aria-hidden className={cn('ml-0.5 size-2 rounded-full', VERDICT_DOT[entry.verdict])} />
              <span className="sr-only">, {VERDICT_LABEL[entry.verdict]}</span>
            </li>
          ))}
        </ul>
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

/**
 * A subject as a line on the map: its bullet and name, where it stands, its
 * route to the end of the semester, and the verdict as a pair of signs.
 */
function StandingRow({ entry, draw, delay }: { entry: SubjectOutlook; draw: boolean; delay: number }) {
  const { subject, stats, outlook, records, verdict } = entry
  const below = stats.bunkable === null && stats.total > 0
  const target = subject.targetPercentage

  return (
    <Link to={`/subjects/${subject.id}`} className="group block py-4">
      <div className="flex items-center gap-3">
        <RouteBullet subject={subject} size="lg" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[1.125rem] leading-[1.05] font-bold tracking-[-0.025em] group-hover:underline md:text-[1.2rem]">
            {subject.code || subject.name}
          </span>
          <span className="mt-1 block truncate text-[0.8125rem] text-snow-faint">
            {subject.code ? subject.name : SUBJECT_TYPE_LABELS[subject.subjectType]} · target {target}%
          </span>
        </span>
        <span
          className={cn(
            'figure flex items-baseline text-[2.4rem] md:text-[2.6rem]',
            stats.total === 0 ? 'text-snow-faint' : below ? 'text-coral' : 'text-snow'
          )}
        >
          <Odometer value={stats.percentage === null ? '–' : String(stats.percentage)} />
          <span className="ml-0.5 text-[0.5em] text-snow-faint">%</span>
        </span>
        <VerdictPair verdict={verdict} room={skipRoom(stats, outlook)} size="sm" className="hidden sm:inline-flex" />
      </div>

      <RouteLine
        records={records}
        outlook={outlook}
        color={subject.color}
        draw={draw}
        delay={delay}
        className="mt-3 mr-2 ml-1"
      />

      <p className="mono-label mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-snow-faint">
        {outlook ? (
          <>
            <span>
              <span className="text-snow">{outlook.remaining}</span> left
            </span>
            {outlook.canSkip === null ? (
              <span className="text-coral">{target}% out of reach</span>
            ) : (
              <>
                <span>
                  <span className={outlook.canSkip > 0 ? 'text-lime' : 'text-coral'}>{outlook.canSkip}</span> can
                  skip
                </span>
                <span>
                  <span className="text-snow">{outlook.mustAttend}</span> must attend
                </span>
              </>
            )}
          </>
        ) : stats.total === 0 ? (
          <span>No classes marked yet</span>
        ) : stats.bunkable !== null ? (
          <span>
            <span className="text-lime">{stats.bunkable}</span> spare right now
          </span>
        ) : stats.comeback !== null ? (
          <span className="text-coral">Attend next {stats.comeback}</span>
        ) : (
          <span className="text-coral">{target}% out of reach</span>
        )}
        
      </p>
    </Link>
  )
}

/**
 * The next few days with classes, each subject marked with whether it could
 * be skipped: the same question as today's, asked a few days early, which is
 * when a trip or a fest actually gets planned.
 */
function ComingUp({
  today,
  terms,
  subjects,
  records
}: {
  today: string
  terms: Term[]
  subjects: SubjectOutlook[]
  records: AttendanceRecord[]
}) {
  const days = useMemo(() => {
    const result: { key: string; entries: SubjectOutlook[] }[] = []
    const list = subjects.map((entry) => entry.subject)
    for (let offset = 1; offset <= 28 && result.length < 4; offset += 1) {
      const key = shiftKey(today, offset)
      if (!hasClasses(dayStatus(terms, key))) continue
      const ids = [...new Set(sessionsForDate(list, [], key).map((slot) => slot.subject.id))]
      if (ids.length === 0) continue
      result.push({
        key,
        entries: ids.map((id) => subjects.find((entry) => entry.subject.id === id)!).filter(Boolean)
      })
    }
    return result
  }, [today, terms, subjects])

  if (subjects.length === 0) return <GetStarted terms={terms} records={records} />

  return (
    <section
      aria-labelledby="coming-up"
      className="panel order-4 flex flex-col bg-night-raised px-4 pt-4 pb-2 md:px-6 md:pt-5 lg:order-none lg:min-h-0 lg:flex-1"
    >
      <div className="flex items-end justify-between gap-3 border-b border-night-line pb-3">
        <h2 id="coming-up" className="poster text-[1.375rem] md:text-[1.5rem]">
          Coming up
        </h2>
        <span className="mono-label pb-1 text-snow-faint">Next {days.length} class days</span>
      </div>
      {days.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center">
          <PixelGlyph name="moon" className="h-12" />
          <p className="max-w-[18rem] text-[0.875rem] text-snow-muted">
            No classes in the next four weeks. Enjoy the break, or check your semester dates.
          </p>
        </div>
      ) : null}
      <ul className="scroll-region -mx-1 min-h-0 flex-1 px-1 empty:hidden">
        {days.map(({ key, entries }) => {
          const attend = entries.filter((entry) => !SAFE.includes(entry.verdict)).length
          const date = keyToDate(key)
          return (
            <li
              key={key}
              className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-4 border-b border-night-line py-3 last:border-0"
            >
              {/* A tear-off date: the weekday over the day of the month. */}
              <span className="text-center">
                <span className="mono-label block text-snow-faint">
                  {key === shiftKey(today, 1) ? 'Tmrw' : formatWeekday(date).slice(0, 3)}
                </span>
                <span className="figure mt-1 block text-[1.9rem] text-snow">{date.getDate()}</span>
              </span>
              <span className="flex min-w-0 flex-wrap gap-1.5">
                {entries.map((entry) => (
                  <Link
                    key={entry.subject.id}
                    to={`/subjects/${entry.subject.id}`}
                    className="flex h-9 items-center gap-2 rounded-full bg-night-high py-1 pr-3 pl-1 text-[0.8125rem] font-semibold transition-colors hover:bg-night-line"
                  >
                    <RouteBullet subject={entry.subject} size="sm" />
                    {entry.subject.code || entry.subject.name}
                    <span aria-hidden className={cn('size-2 rounded-full', VERDICT_DOT[entry.verdict])} />
                    <span className="sr-only">, {VERDICT_LABEL[entry.verdict]}</span>
                  </Link>
                ))}
              </span>
              <span className={cn('mono-label text-right', attend ? 'text-coral' : 'text-lime')}>
                {attend ? `${attend} to attend` : 'All skippable'}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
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
  return `Today: ${parts.join(', ')}. See you tomorrow.`
}

/** "Week 10 of 16", when a semester is running, after the date. */
function TermProgress({ term, today, status }: { term: Term | null; today: string; status: DayStatus }) {
  if (!term || (status.kind !== 'class' && status.kind !== 'break')) return null
  const week = Math.floor(daysBetween(term.start, today) / 7) + 1
  const weeks = Math.ceil((daysBetween(term.start, term.end) + 1) / 7)
  return <span className="text-snow-faint">{` · Week ${Math.min(week, weeks)} of ${weeks}`}</span>
}

/**
 * For an account with nothing in it yet: the three things that make Today
 * useful, each ticked off as it happens, so the empty space is a plan.
 */
function GetStarted({ terms, records }: { terms: Term[]; records: AttendanceRecord[] }) {
  const steps = [
    { glyph: 'sprout' as const, title: 'Add your subjects', text: 'Pick the days each one meets.', to: '/subjects', done: false },
    {
      glyph: 'moon' as const,
      title: 'Add semester dates',
      text: 'So breaks and the last day are counted.',
      to: ADD_TERM_PATH,
      done: terms.length > 0
    },
    { glyph: 'flower' as const, title: 'Mark your first class', text: 'Every kept day grows a flower.', to: '/calendar', done: records.length > 0 }
  ]
  return (
    <section
      aria-labelledby="get-started"
      className="panel order-4 relative isolate flex flex-col overflow-hidden bg-night-raised px-4 pt-4 pb-4 md:px-6 md:pt-5 lg:order-none lg:min-h-0 lg:flex-1"
    >
      {/* Kept to the corner, behind no text. */}
      <Halftone
        alive
        color="color-mix(in srgb, var(--color-lime) 35%, transparent)"
        className="top-[50%] left-[78%]"
        style={{ '--hx': '75%', '--hy': '75%' } as React.CSSProperties}
      />
      <div className="flex items-end justify-between gap-3 border-b border-night-line pb-3">
        <h2 id="get-started" className="poster text-[1.375rem] md:text-[1.5rem]">
          Get started
        </h2>
        <span className="mono-label pb-1 text-snow-faint">3 steps</span>
      </div>
      <ol className="mt-1 flex-1">
        {steps.map((step) => (
          <li key={step.title}>
            <Link
              to={step.to}
              className="group flex items-center gap-4 border-b border-night-line py-4 last:border-0"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-night-high">
                <PixelGlyph name={step.glyph} className="h-7" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[1rem] font-bold', step.done && 'text-snow-faint line-through')}>
                  {step.title}
                </span>
                <span className="mt-0.5 block text-[0.8125rem] text-snow-muted">{step.text}</span>
              </span>
              <ArrowUpRight size={16} className="shrink-0 text-snow-faint transition-colors group-hover:text-snow" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "17 Dec": short enough for a mono label. */
const shortDate = (key: string) => {
  const [, month, dayOfMonth] = key.split('-').map(Number)
  return `${dayOfMonth} ${MONTHS[month - 1]}`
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

  const art = <PixelGlyph name={status.kind === 'break' ? 'star' : status.kind === 'after' ? 'sprout' : 'moon'} />
  return <Empty icon={icon} art={art} title={title} text={text} action={action} />
}
