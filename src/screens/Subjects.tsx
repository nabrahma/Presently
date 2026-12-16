import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Archive, Layers, Plus } from '../components/Icons'
import { Empty } from '../components/Empty'
import { Halftone } from '../components/Pixel'
import { Odometer } from '../components/Odometer'
import { RouteLine } from '../components/Route'
import { Sheet } from '../components/Sheet'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { VerdictPair, VERDICT_LABEL } from '../components/Verdict'
import { cn } from '../lib/cn'
import { skipRoom } from '../lib/forecast'
import { inkOn, routeLabel } from '../lib/route'
import { useStore } from '../lib/store'
import { compareOutlooks, useOutlooks, type SubjectOutlook } from '../lib/useOutlooks'
import { SUBJECT_TYPE_LABELS, WEEKDAY_LABELS, type Term } from '../types'
import { formatDayMonth, formatWeekday, keyToDate, shiftKey } from '../lib/date'
import { dayStatus, hasClasses } from '../lib/term'

let drawnThisSession = false
const NO_TERMS: Term[] = []

/** The next day the subject meets, today included, in a few words. */
function nextClass(weekdays: number[], terms: Term[], today: string): string | null {
  if (weekdays.length === 0) return null
  for (let offset = 0; offset <= 35; offset += 1) {
    const key = shiftKey(today, offset)
    if (!hasClasses(dayStatus(terms, key))) continue
    const date = keyToDate(key)
    if (!weekdays.includes(date.getDay())) continue
    if (offset === 0) return 'today'
    if (offset === 1) return 'tomorrow'
    return `${formatWeekday(date).slice(0, 3)} ${formatDayMonth(date)}`
  }
  return null
}

/*
  Every subject is a folder in its own colour, filed worst first. Each one
  answers the same questions in the same place: where it stands, how many
  classes are left, how many can go. A folder is a link; everything else
  about a subject is on its own screen.
*/
export function Subjects() {
  const { subjects, profile, addSubject } = useStore()
  const { list, today } = useOutlooks()
  const terms = profile?.terms ?? NO_TERMS
  const [adding, setAdding] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const [draw] = useState(() => {
    const first = !drawnThisSession
    drawnThisSession = true
    return first
  })

  const archivedCount = subjects.filter((subject) => subject.isArchived).length
  const activeCount = subjects.length - archivedCount
  const visible = useMemo(
    () =>
      list
        .filter((entry) => entry.subject.isArchived === showArchived)
        .sort(showArchived ? (a, b) => a.subject.name.localeCompare(b.subject.name) : compareOutlooks),
    [list, showArchived]
  )

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-4 px-1 pt-2 pb-5 md:pt-1">
        <div className="lg:flex lg:items-baseline lg:gap-4">
          <h1 className="poster text-[clamp(2.5rem,10vw,4rem)] lg:text-[clamp(2.75rem,3.4vw,3.75rem)]">Subjects</h1>
          <p className="poster text-[clamp(2.5rem,10vw,4rem)] text-snow-faint lg:text-[clamp(2.75rem,3.4vw,3.75rem)]">
            {activeCount} this semester
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Subject filter" className="flex rounded-full bg-night-raised p-1">
            {(
              [
                [false, 'Active', activeCount],
                [true, 'Archived', archivedCount]
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={label}
                role="tab"
                type="button"
                aria-selected={showArchived === key}
                onClick={() => setShowArchived(key)}
                className={cn(
                  'relative flex h-10 items-center gap-2 rounded-full px-4 text-[0.875rem] font-semibold transition-colors duration-150',
                  showArchived === key ? 'text-night' : 'text-snow-muted hover:text-snow'
                )}
              >
                {showArchived === key ? (
                  <motion.span
                    layoutId="subject-filter"
                    className="absolute inset-0 rounded-full bg-snow"
                    transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                  />
                ) : null}
                <span className={cn('relative', showArchived === key && 'pixel-label')}>{label}</span>
                <span className="relative font-mono text-[0.75rem] opacity-60">{count}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn-lime h-12 px-5"
            aria-label="Add a subject"
            onClick={() => setAdding(true)}
          >
            <Plus size={18} strokeWidth={2.4} />
            <span className="hidden sm:inline">Add subject</span>
          </button>
        </div>
      </header>

      {visible.length === 0 ? (
        <div className="paper panel p-2">
          <Empty
            icon={showArchived ? <Archive size={18} /> : <Layers size={18} />}
            title={showArchived ? 'Nothing archived' : 'No subjects yet'}
            text={
              showArchived
                ? 'Archived subjects keep their history but leave your daily check-in and summary.'
                : 'Add each subject once, with the days it meets. Everything else follows from that.'
            }
            action={
              showArchived ? null : (
                <button type="button" className="btn-primary" onClick={() => setAdding(true)}>
                  Add subject
                </button>
              )
            }
          />
        </div>
      ) : (
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.ul
            key={String(showArchived)}
            className="grid flex-1 grid-cols-1 gap-x-3 gap-y-4 md:grid-cols-2 scroll-fade lg:-mx-1 lg:min-h-0 lg:auto-rows-[minmax(min-content,1fr)] lg:overflow-y-auto lg:overscroll-contain lg:px-1 lg:pt-1 xl:grid-cols-3 xl:gap-x-4"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
            {visible.map((entry, index) => (
              <li key={entry.subject.id} className="min-w-0">
                <Folder entry={entry} draw={draw} delay={index * 110} today={today} terms={terms} />
              </li>
            ))}
          </motion.ul>
        </AnimatePresence>
      )}

      <Sheet
        open={adding}
        onClose={() => setAdding(false)}
        title="New subject"
        description="All of this can be changed later."
      >
        <SubjectForm
          submitLabel="Add subject"
          defaultTarget={profile?.defaultTargetPercentage ?? 75}
          existingNames={subjects.map((subject) => subject.name)}
          onSubmit={async (draft: SubjectDraft) => {
            await addSubject(draft)
            setAdding(false)
          }}
          onCancel={() => setAdding(false)}
        />
      </Sheet>
    </div>
  )
}

/**
 * A subject as a folder: a tab with its route letters, a body in its colour,
 * and inside, a black screen with its route, so lime and coral keep their
 * meaning on any folder colour.
 */
function Folder({
  entry,
  draw,
  delay,
  today,
  terms
}: {
  entry: SubjectOutlook
  draw: boolean
  delay: number
  today: string
  terms: Term[]
}) {
  const { subject, stats, outlook, records, verdict } = entry
  const ink = inkOn(subject.color)
  const below = stats.bunkable === null && stats.total > 0
  const scheduled = new Set(subject.schedule.map((item) => item.weekday))
  const next = nextClass(subject.schedule.map((item) => item.weekday), terms, today)
  const recent = records
    .filter((record) => record.status === 'present' || record.status === 'absent')
    .sort((x, y) => x.recordDate.localeCompare(y.recordDate) || x.sessionIndex - y.sessionIndex)
    .slice(-12)
    .map((record) => record.status)

  return (
    <Link
      to={`/subjects/${subject.id}`}
      aria-label={`${subject.code ? `${subject.code}, ` : ''}${subject.name}`}
      className="group relative flex h-full flex-col pt-8 transition-[translate] duration-200 ease-out hover:-translate-y-1"
      style={{ color: ink }}
    >
      {/* The folder's tab. */}
      <span
        className="absolute top-0 left-0 flex h-9 items-center gap-2 rounded-t-[1.1rem] px-4 pb-1 font-mono text-[0.75rem] font-semibold tracking-[0.06em] uppercase"
        style={{ backgroundColor: subject.color }}
      >
        {routeLabel(subject)}
        <span className="opacity-60">{SUBJECT_TYPE_LABELS[subject.subjectType]}</span>
      </span>

      <div
        className="relative isolate flex flex-1 flex-col overflow-hidden rounded-panel rounded-tl-none px-4 pt-4 pb-4 md:px-5 md:pt-5"
        style={{ backgroundColor: subject.color }}
      >
        {/* A pool of ink dots behind the figures: the folder printed, not filled. */}
        <Halftone color="rgb(0 0 0 / 0.3)" style={{ '--hx': '78%', '--hy': '42%' } as React.CSSProperties} />

        <div className="relative flex items-start justify-between gap-3">
          <h2 className="poster text-[1.5rem] [overflow-wrap:anywhere] lg:min-h-[2em]">{subject.name}</h2>
          {!subject.isArchived ? <VerdictPair verdict={verdict} room={skipRoom(stats, outlook)} size="sm" /> : null}
        </div>

        <div className="relative mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[0.75rem] uppercase">
          {next ? (
            <span>
              <span className="opacity-60">Next</span> {next}
            </span>
          ) : null}
          {recent.length > 0 ? (
            <span className="flex items-center gap-1" role="img" aria-label={`Last ${recent.length} classes: ${recent.filter((r) => r === 'present').length} attended`}>
              {recent.map((status, index) => (
                <span
                  key={index}
                  aria-hidden
                  className={cn(
                    'size-2.5 rounded-full ring-1 ring-current/30',
                    status === 'present' ? 'bg-current' : 'bg-transparent'
                  )}
                />
              ))}
            </span>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <p className="figure flex items-baseline text-[clamp(4.5rem,17vw,6.25rem)] lg:text-[clamp(4.5rem,6vw,6.75rem)]">
            <Odometer value={stats.percentage === null ? '–' : String(stats.percentage)} />
            <span className="ml-1 text-[0.4em] opacity-60">%</span>
          </p>
          {/* White on a dark plate, so the figures read the same on every
              folder colour and over the dots. */}
          <div className="mb-2 shrink-0 rounded-xl bg-night/85 px-3 py-2 text-right font-mono text-[0.75rem] leading-relaxed text-snow uppercase backdrop-blur-sm">
            <p>
              {stats.present}/{stats.total} attended
            </p>
            <p className="text-snow-muted">Target {subject.targetPercentage}%</p>
            {below ? <p className="font-semibold text-coral">Below target</p> : null}
          </div>
        </div>

        {/* The screen: the route, on black. */}
        <div className="mt-3 rounded-[1.15rem] bg-night px-4 pt-3 pb-3.5 text-snow">
          <div className="flex items-center justify-between gap-2">
            <span className="mono-label text-snow-faint">
              {!subject.isArchived ? VERDICT_LABEL[verdict] : 'Archived'}
            </span>
            <span className="flex gap-1" role="img" aria-label={`Meets ${[...scheduled].map((day) => WEEKDAY_LABELS[day]).join(', ') || 'on no set days'}`}>
              {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
                <span
                  key={weekday}
                  aria-hidden
                  className={cn(
                    'grid size-5 place-items-center rounded-full font-mono text-[0.6875rem]',
                    scheduled.has(weekday) ? 'bg-snow text-night' : 'text-snow-faint'
                  )}
                >
                  {WEEKDAY_LABELS[weekday][0]}
                </span>
              ))}
            </span>
          </div>
          <RouteLine
            records={records}
            outlook={outlook}
            color={subject.color}
            draw={draw}
            delay={delay}
            className="mt-3 mr-1.5 ml-1"
          />
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-night-line pt-3">
            <Figure label="Left" value={outlook ? outlook.remaining : null} />
            <Figure
              label="Can skip"
              value={outlook ? outlook.canSkip : stats.bunkable}
              tone={(outlook ? outlook.canSkip : stats.bunkable) ? 'text-lime' : 'text-coral'}
            />
            <Figure label="Must attend" value={outlook ? outlook.mustAttend : stats.comeback} />
          </dl>
        </div>
      </div>
    </Link>
  )
}

function Figure({ label, value, tone }: { label: string; value: number | null; tone?: string }) {
  return (
    <div className="min-w-0">
      <dt className="mono-label text-snow-faint">{label}</dt>
      <dd className={cn('figure mt-1.5 text-[2rem]', value === null ? 'text-snow-faint' : (tone ?? 'text-snow'))}>
        {value === null ? '–' : <Odometer value={String(value)} />}
      </dd>
    </div>
  )
}
