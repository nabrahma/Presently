import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Archive, Layers, Plus } from '../components/Icons'
import { SubjectCode, abbreviation } from '../components/SubjectCode'
import { Empty } from '../components/Empty'
import { Odometer } from '../components/Odometer'
import { SemesterStrip } from '../components/SemesterStrip'
import { Sheet } from '../components/Sheet'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { VerdictChip } from '../components/Verdict'
import { cn } from '../lib/cn'
import { useStore } from '../lib/store'
import { compareOutlooks, useOutlooks, type SubjectOutlook } from '../lib/useOutlooks'
import { SUBJECT_TYPE_LABELS, WEEKDAY_LABELS } from '../types'

/*
  Every subject, worst first, each card answering the same three questions in
  the same place: how many are left, how many can go, how many must be
  attended. A card is a link: everything else about a subject is one tap away
  on its own screen rather than unfolded in place.
*/
export function Subjects() {
  const { subjects, profile, addSubject } = useStore()
  const { list } = useOutlooks()
  const [adding, setAdding] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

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
    <>
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-4 px-1 pt-2 pb-5 md:px-0 md:pt-1 md:pb-7">
        <div className="min-w-0">
          <p className="text-[0.85rem] font-semibold text-snow-muted md:text-base">
            {activeCount} {activeCount === 1 ? 'subject' : 'subjects'} this semester
          </p>
          <h1 className="poster mt-2 text-[clamp(2.2rem,9.5vw,4.25rem)]">Subjects</h1>
        </div>
        <button
          type="button"
          className="btn-lime h-12 px-5"
          aria-label="Add a subject"
          onClick={() => setAdding(true)}
        >
          <Plus size={16} />
          <span>
            Add<span className="hidden sm:inline"> subject</span>
          </span>
        </button>

        <div role="tablist" aria-label="Subject filter" className="flex w-full gap-1 border-b-2 border-night-line">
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
                'relative -mb-[2px] flex h-11 items-center gap-2 px-3 text-[0.92rem] font-bold transition-colors duration-150',
                showArchived === key ? 'text-snow' : 'text-snow-faint hover:text-snow-muted'
              )}
            >
              {label}
              <span className="tabular-nums text-snow-faint">{count}</span>
              {showArchived === key ? (
                <motion.span
                  layoutId="subject-filter"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-lime"
                  transition={{ type: 'spring', duration: 0.4, bounce: 0 }}
                />
              ) : null}
            </button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <div className="paper pixel-panel p-2">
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
            className="grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3 2xl:grid-cols-3"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          >
            {visible.map((entry) => (
              <li key={entry.subject.id}>
                <SubjectCard entry={entry} />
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
    </>
  )
}

function SubjectCard({ entry }: { entry: SubjectOutlook }) {
  const { subject, stats, outlook, records, verdict } = entry
  const below = stats.bunkable === null && stats.total > 0
  const days =
    subject.schedule
      .map(({ weekday, sessionsPerDay }) => WEEKDAY_LABELS[weekday] + (sessionsPerDay > 1 ? ` ×${sessionsPerDay}` : ''))
      .join(' ') || 'No days set'

  return (
    <Link
      to={`/subjects/${subject.id}`}
      aria-label={`${subject.code ? `${subject.code}, ` : ''}${subject.name}`}
      className="group flex h-full flex-col pixel-panel bg-night-raised px-4 pt-4 pb-4 transition-[background-color] duration-150 hover:bg-[#232324] md:px-5 md:pt-5"
    >
      <div className="flex items-start gap-3">
        <span
          className="@container grid h-10 w-[4.25rem] shrink-0 place-items-center p-1.5 text-ink"
          style={{ backgroundColor: `color-mix(in srgb, ${subject.color} 24%, white)` }}
        >
          <SubjectCode label={abbreviation(subject)} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[1rem] leading-tight font-extrabold tracking-[-0.02em] [overflow-wrap:anywhere]">
            {subject.name}
          </span>
          <span className="mt-1 block text-[0.76rem] text-snow-faint">
            {SUBJECT_TYPE_LABELS[subject.subjectType]}, {days}
          </span>
        </span>
        {!subject.isArchived ? <VerdictChip verdict={verdict} /> : null}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <p
          className={cn(
            'figure flex items-baseline text-[3.1rem]',
            stats.total === 0 ? 'text-snow-faint' : below ? 'text-coral' : 'text-snow'
          )}
        >
          <Odometer value={stats.percentage === null ? '–' : String(stats.percentage)} />
          <span className="ml-1 text-[0.45em]">%</span>
        </p>
        <p className="pb-1.5 text-right text-[0.76rem] font-semibold text-snow-faint">
          {stats.present}/{stats.total} attended
          <br />
          Target {subject.targetPercentage}%
        </p>
      </div>

      <SemesterStrip records={records} outlook={outlook} size="sm" className="mt-3" />
      {/* Cards in a row share a height; the figures sit on the same line. */}
      <div aria-hidden className="min-h-4 flex-1" />

      <dl className="grid grid-cols-3 gap-2 border-t border-night-line pt-3">
        <Figure label="Left" value={outlook ? outlook.remaining : null} />
        <Figure
          label="Can skip"
          value={outlook ? outlook.canSkip : stats.bunkable}
          tone={(outlook ? outlook.canSkip : stats.bunkable) ? 'good' : 'bad'}
          note={outlook ? undefined : 'right now'}
        />
        <Figure
          label="Must attend"
          value={outlook ? outlook.mustAttend : stats.comeback}
          note={outlook ? undefined : stats.comeback ? 'in a row' : undefined}
        />
      </dl>
    </Link>
  )
}

function Figure({
  label,
  value,
  tone,
  note
}: {
  label: string
  value: number | null
  tone?: 'good' | 'bad'
  note?: string
}) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.72rem] font-semibold text-snow-faint">{label}</dt>
      <dd
        className={cn(
          'figure mt-1 text-[1.75rem]',
          value === null ? 'text-snow-faint' : tone === 'good' ? 'text-lime' : tone === 'bad' ? 'text-coral' : 'text-snow'
        )}
      >
        {value === null ? '–' : <Odometer value={String(value)} />}
        {note ? <span className="ml-1 font-sans text-[0.68rem] font-semibold text-snow-faint">{note}</span> : null}
      </dd>
    </div>
  )
}
