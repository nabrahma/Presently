import { useId, useMemo, useRef, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, ArrowUpRight, Layers, Plus, ChevronRight } from '../components/Icons'
import { SubjectCode, abbreviation } from '../components/SubjectCode'
import { ClassTally } from '../components/ClassTally'
import { Folder } from '../components/Folder'
import './Subjects.css'
import { Empty } from '../components/Empty'
import { Meter } from '../components/Gauge'
import { Sheet } from '../components/Sheet'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { attendanceStats, safetyZone } from '../lib/attendanceMath'
import { useStore } from '../lib/store'
import { WEEKDAY_LABELS, SUBJECT_TYPE_LABELS, type AttendanceRecord, type Subject } from '../types'

export function Subjects() {
  const { subjects, records, profile, addSubject } = useStore()
  const [adding, setAdding] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const [expanded, setExpanded] = useState<string | null>(null)

  const archivedCount = subjects.filter((subject) => subject.isArchived).length
  const activeCount = subjects.length - archivedCount
  const visible = useMemo(
    () =>
      subjects
        .filter((subject) => (showArchived ? subject.isArchived : !subject.isArchived))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [showArchived, subjects]
  )

  const recordsBySubject = useMemo(() => {
    const map = new Map<string, AttendanceRecord[]>()
    for (const record of records) {
      const list = map.get(record.subjectId)
      if (list) list.push(record)
      else map.set(record.subjectId, [record])
    }
    return map
  }, [records])

  return (
    <>
      <header className="deck-head">
        <h1 className="poster flex items-center gap-3 text-[clamp(2.6rem,6vw,5rem)]">
          Subjects <Folder open={expanded !== null} />
        </h1>
        <div role="tablist" aria-label="Subject filter" className="flex items-center gap-1">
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
              onClick={() => {
                if (key !== showArchived) setExpanded(null)
                setShowArchived(key)
              }}
              className="deck-filter"
            >
              {label}
              <span>{count}</span>
            </button>
          ))}
        </div>
        <button type="button" className="deck-add" aria-label="Add a subject" onClick={() => setAdding(true)}>
          <Plus size={18} /> Add<span className="hidden sm:inline"> subject</span>
        </button>
      </header>

      {visible.length === 0 ? (
        <div className="paper pixel-panel">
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
        <div className="deck" key={String(showArchived)}>
          {visible.map((subject, index) => (
            <SubjectTile
              key={subject.id}
              index={index}
              open={expanded === subject.id}
              onToggle={() => setExpanded(expanded === subject.id ? null : subject.id)}
              subject={subject}
              records={recordsBySubject.get(subject.id) ?? []}
            />
          ))}
        </div>
      )}

      {!showArchived && <WeekGraph subjects={visible} expanded={expanded} />}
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

// This graph takes only spare height. The subject list always gets priority.
function WeekGraph({ subjects, expanded }: { subjects: Subject[]; expanded: string | null }) {
  const days = [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const slots = subjects.flatMap((subject, index) => {
      const count = subject.schedule.find((s) => s.weekday === day)?.sessionsPerDay ?? 0
      return count > 0 ? [{ id: subject.id, count, color: covers[index % covers.length] }] : []
    })
    return { day, slots, count: slots.reduce((sum, s) => sum + s.count, 0) }
  })
  const total = days.reduce((sum, d) => sum + d.count, 0)
  const max = Math.max(...days.map((d) => d.count))
  if (!total) return null
  return (
    <div className="week-space">
      <section className="week-chart" aria-label="Typical weekly schedule">
        <div className="flex items-center justify-between gap-2">
          <h2 className="poster text-[1.65rem] md:text-[2rem]">Weekly load</h2>
          <span className="text-xs font-bold text-snow-muted md:text-sm">
            {total} {total === 1 ? 'class' : 'classes'} per week
          </span>
        </div>
        <div className="week-bars">
          {days.map(({ day, slots, count }, i) => (
            <div
              key={day}
              className="week-day"
              role="img"
              aria-label={`${WEEKDAY_LABELS[day]}, ${count} scheduled`}
            >
              <div className="week-track">
                <span className="font-poster text-xl leading-none">{count}</span>
                {slots.map((slot) => (
                  <span
                    key={slot.id}
                    className="week-block"
                    style={{
                      height: `${(slot.count / max) * 70}%`,
                      backgroundColor: slot.color,
                      opacity: expanded && expanded !== slot.id ? 0.3 : 1,
                      animationDelay: `${i * 42}ms`
                    }}
                  />
                ))}
              </div>
              <span className="text-xs font-bold text-snow-muted">{WEEKDAY_LABELS[day]}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

const covers = ['#b4a2ff', '#ffda6a', '#ff9076', '#a5e8d3', '#96c6ff', '#d1f882']

function SubjectTile({
  subject,
  index,
  records,
  open,
  onToggle
}: {
  subject: Subject
  index: number
  records: AttendanceRecord[]
  open: boolean
  onToggle: () => void
}) {
  const id = useId()
  const row = useRef<HTMLElement>(null)
  useEffect(() => {
    if (open && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      row.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [open])
  const stats = attendanceStats(records, subject.targetPercentage)
  const zone = safetyZone(stats.percentage, subject.targetPercentage)
  const label = abbreviation(subject)
  const margin =
    stats.total === 0
      ? 'No classes yet'
      : stats.bunkable !== null
        ? `${stats.bunkable} spare`
        : stats.comeback === null
          ? 'Unreachable'
          : `Attend next ${stats.comeback}`

  return (
    <article
      ref={row}
      className="deck-tile pixel-drawer"
      data-open={open}
      style={{ backgroundColor: covers[index % covers.length], animationDelay: `${Math.min(6, index) * 38}ms` }}
      onTransitionEnd={(event) => {
        if (
          open &&
          event.propertyName === 'grid-template-rows' &&
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          event.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        }
      }}
    >
      <button type="button" className="deck-row" onClick={onToggle} aria-expanded={open} aria-controls={id}>
        <span className="deck-code">
          <SubjectCode label={label} />
          {subject.code && <span className="sr-only">{subject.code}</span>}
        </span>
        <span className="min-w-0">
          <span className="deck-name">{subject.name}</span>
          <span className="deck-meta">
            {stats.total > 0 && (
              <>
                <span>
                  {stats.present}/{stats.total}
                </span>{' '}
                ·{' '}
              </>
            )}
            {margin}
          </span>
        </span>
        <span className="deck-schedule">
          {SUBJECT_TYPE_LABELS[subject.subjectType]}
          <span>
            {subject.schedule
              .map(
                ({ weekday, sessionsPerDay }) =>
                  WEEKDAY_LABELS[weekday] + (sessionsPerDay > 1 ? ` ×${sessionsPerDay}` : '')
              )
              .join(' · ') || 'No days set'}
          </span>
        </span>
        <span className="deck-recent">
          <span>Recent classes</span>
          {records.length > 0 ? <ClassTally records={records} limit={8} compact /> : 'No records yet'}
        </span>
        <span className="deck-percent">
          <span className="poster">{stats.percentage === null ? '—' : `${stats.percentage}%`}</span>
          <span>Target {subject.targetPercentage}%</span>
        </span>
        <span className="deck-toggle">
          <ChevronRight size={18} />
        </span>
      </button>
      <div id={id} className="deck-reveal" inert={!open} aria-hidden={!open}>
        <div className="min-h-0 overflow-hidden">
          <div className="deck-detail">
            <div className="min-w-0">
              <p className="mb-1 flex items-center gap-2 font-extrabold [overflow-wrap:anywhere]">
                <span className="size-3 shrink-0 border border-ink" style={{ background: subject.color }} />
                {subject.code && subject.code + ' · '}
                {SUBJECT_TYPE_LABELS[subject.subjectType]}
              </p>
              <div className="deck-week" aria-label="Sessions per weekday">
                {[1, 2, 3, 4, 5, 6, 0].map((day, i) => {
                  const count = subject.schedule.find((s) => s.weekday === day)?.sessionsPerDay ?? 0
                  return (
                    <span
                      role="img"
                      aria-label={`${WEEKDAY_LABELS[day]}, ${count} sessions`}
                      key={day}
                      data-scheduled={count > 0}
                      style={{ animationDelay: `${i * 24}ms` }}
                      title={`${WEEKDAY_LABELS[day]} · ${count} sessions`}
                    >
                      {WEEKDAY_LABELS[day][0]}
                      <span>{count || '–'}</span>
                    </span>
                  )
                })}
              </div>
            </div>
            <div className="deck-progress">
              <div className="mb-3 flex flex-wrap justify-between gap-1 font-bold">
                <span>
                  {stats.total === 0 ? 'Unmarked' : stats.bunkable === null ? 'Below target' : 'On target'}
                </span>
                <span>Target {subject.targetPercentage}%</span>
              </div>
              <Meter percentage={stats.percentage} target={subject.targetPercentage} zone={zone} surface="night" />
            </div>
            <Link to={`/subjects/${subject.id}`} className="deck-link">
              View history &amp; edit <ArrowUpRight />
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}
