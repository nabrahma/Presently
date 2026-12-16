import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Archive, ArchiveRestore, ChevronLeft, History, Pencil, Trash2 } from '../components/Icons'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Empty } from '../components/Empty'
import { Odometer } from '../components/Odometer'
import { Halftone } from '../components/Pixel'
import { RouteBullet, RouteLegend, RouteLine } from '../components/Route'
import { Sheet } from '../components/Sheet'
import { StatusControl } from '../components/StatusControl'
import { Booting } from '../components/Booting'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { VerdictPair, VERDICT_LABEL } from '../components/Verdict'
import { WhatIf } from '../components/WhatIf'
import { cn } from '../lib/cn'
import { keyToDate } from '../lib/date'
import { skipRoom } from '../lib/forecast'
import { inkOn, routeLabel } from '../lib/route'
import { weeklyLoad } from '../lib/schedule'
import { useStore } from '../lib/store'
import { useOutlooks, type SubjectOutlook } from '../lib/useOutlooks'
import {
  STATUS_LABELS,
  SUBJECT_TYPE_LABELS,
  WEEKDAY_LABELS,
  type AttendanceRecord,
  type AttendanceStatus
} from '../types'

export function SubjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { subjects, hydrated, updateSubject, deleteSubject, setRecords, removeRecord } = useStore()
  const { byId, list } = useOutlooks()

  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [skips, setSkips] = useState<number | null>(null)

  const entry = id ? byId.get(id) : undefined
  const subjectRecords = useMemo(
    () =>
      [...(entry?.records ?? [])].sort((a, b) =>
        a.recordDate === b.recordDate
          ? a.sessionIndex - b.sessionIndex
          : b.recordDate.localeCompare(a.recordDate)
      ),
    [entry?.records]
  )

  // Deciding before the first fetch lands would bounce a returning user away
  // from a subject that does exist.
  if (!hydrated) return <Booting />
  if (!entry) return <Navigate to="/subjects" replace />

  const { subject, stats, outlook, verdict } = entry
  const target = subject.targetPercentage
  const below = stats.bunkable === null && stats.total > 0
  const perWeek = weeklyLoad(subject)
  const ink = inkOn(subject.color)
  // The what-if starts at zero, so the route shows the plain forecast until
  // someone actually spends a skip on it.
  const planned = skips ?? 0
  const siblings = list.filter((item) => item.subject.isArchived === subject.isArchived)

  const facts: [string, string][] = [
    ['Code', subject.code || '–'],
    ['Type', SUBJECT_TYPE_LABELS[subject.subjectType]],
    ['Days', perWeek > 0 ? subject.schedule.map((item) => WEEKDAY_LABELS[item.weekday]).join(' ') : 'No timetable'],
    ['Target', `${target}%`]
  ]

  return (
    <>
      <header className="flex items-end justify-between gap-3 px-1 pt-1 pb-4">
        <div className="min-w-0">
          <Link
            to="/subjects"
            className="-ml-1 inline-flex h-9 items-center gap-1 text-sm font-medium text-snow-muted hover:text-snow"
          >
            <ChevronLeft size={16} />
            Subjects
          </Link>
          <h1 className="poster mt-1 text-[clamp(2.2rem,9vw,3.9rem)] [overflow-wrap:anywhere] lg:text-[clamp(2.4rem,3.4vw,3.4rem)]">
            {subject.name}
          </h1>
        </div>
        <button
          type="button"
          aria-label={`Edit ${subject.name}`}
          title={`Edit ${subject.name}`}
          onClick={() => setEditing(true)}
          className="keycap mb-1 grid size-11 shrink-0 place-items-center text-snow hover:bg-night-high"
        >
          <Pencil size={17} />
        </button>
      </header>

      <div className="flex flex-1 flex-col gap-3 lg:grid lg:min-h-[36rem] lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)] lg:gap-4">
        {/* ------------------------------------------- the folder */}
        <div className="flex min-w-0 flex-col lg:col-span-7 lg:min-h-0">
          <div className="flex min-h-0 flex-1">
            <div
              className="relative isolate flex min-w-0 flex-1 flex-col overflow-hidden rounded-panel p-2.5 md:p-3"
              style={{ backgroundColor: subject.color, color: ink }}
            >
              <Halftone color="rgb(0 0 0 / 0.3)" style={{ '--hx': '62%', '--hy': '6%' } as React.CSSProperties} />
              <div className="flex items-center justify-between gap-3 px-2.5 pt-1 pb-3">
                <span className="flex items-center gap-2.5">
                  <RouteBullet subject={subject} size="md" className="ring-2 ring-current" />
                  <span className="font-mono text-[0.75rem] font-semibold tracking-[0.06em] uppercase">
                    {subject.isArchived ? 'Archived' : VERDICT_LABEL[verdict]}
                  </span>
                </span>
                {!subject.isArchived ? <VerdictPair verdict={verdict} room={skipRoom(stats, outlook)} size="md" /> : null}
              </div>

              {/* The index card: everything about where this subject stands. */}
              <section
                aria-label="Standing"
                className="paper panel flex min-h-0 flex-1 flex-col overflow-hidden px-4 pt-4 pb-4 md:px-6 md:pt-5"
              >
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-b border-line pb-4 sm:grid-cols-4 lg:[@media(max-height:700px)]:hidden">
                  {facts.map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="mono-label text-ink-faint">{label}</dt>
                      <dd className="mt-1 truncate font-mono text-[0.8125rem] font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                  <p
                    className={cn(
                      'figure flex items-baseline text-[clamp(5.5rem,26vw,8.5rem)] lg:text-[clamp(3.75rem,min(6.5vw,11vh),7rem)]',
                      stats.total === 0 ? 'text-ink-faint' : below ? 'text-coral-deep' : 'text-ink'
                    )}
                  >
                    <Odometer value={stats.percentage === null ? '–' : String(stats.percentage)} rollIn />
                    <span className="ml-1 text-[0.38em] text-ink-faint">%</span>
                  </p>
                  <p className="mono-label pb-3 text-ink-muted">
                    {stats.present} of {stats.total} attended
                  </p>
                </div>

                <dl className="mt-3 grid grid-cols-3 border-t border-line pt-3.5">
                  {outlook ? (
                    <>
                      <Figure label="Classes left" value={String(outlook.remaining)} />
                      <Figure
                        label="Can skip"
                        value={outlook.canSkip === null ? '–' : String(outlook.canSkip)}
                        tone={outlook.canSkip ? 'good' : 'bad'}
                      />
                      <Figure label="Must attend" value={String(outlook.mustAttend)} />
                    </>
                  ) : (
                    <>
                      <Figure label="Classes" value={String(stats.total)} />
                      <Figure
                        label="Margin"
                        value={
                          stats.bunkable !== null
                            ? String(stats.bunkable)
                            : stats.comeback !== null
                              ? String(stats.comeback)
                              : '–'
                        }
                        note={stats.bunkable !== null ? 'spare now' : stats.comeback !== null ? 'needed' : 'unreachable'}
                        tone={stats.bunkable ? 'good' : 'bad'}
                      />
                      <Figure label="Best case" value="–" note="add dates" />
                    </>
                  )}
                </dl>

                <p className="mt-3.5 max-w-[46ch] text-[1rem] leading-relaxed text-ink-muted lg:[@media(max-height:760px)]:hidden">
                  {explain(entry)}
                </p>

                {/* The route, on a black screen, so its colours keep their meaning. */}
                <div className="mt-auto pt-4">
                  <div className="rounded-[1.15rem] bg-night px-4 pt-3.5 pb-4 text-snow md:px-5">
                    <RouteLine
                      records={entry.records}
                      outlook={outlook}
                      color={subject.color}
                      preview={outlook ? planned : 0}
                      size="lg"
                      draw
                      className="mr-2 ml-1"
                    />
                    <RouteLegend color={subject.color} className="mt-3.5" />
                  </div>
                </div>
              </section>
            </div>

            {/* Every other subject, as tabs on the folder's edge. */}
            {siblings.length > 1 ? (
              <nav
                aria-label="Other subjects"
                className="scroll-fade -ml-px hidden min-h-0 w-11 shrink-0 flex-col gap-2 pt-14 [scrollbar-width:none] md:flex lg:overflow-y-auto"
              >
                {siblings.map((item) => {
                  const current = item.subject.id === subject.id
                  return (
                    <Link
                      key={item.subject.id}
                      to={`/subjects/${item.subject.id}`}
                      aria-current={current ? 'page' : undefined}
                      className={cn(
                        'flex max-h-[6.5rem] min-h-[3.25rem] flex-1 items-center justify-center rounded-r-[1.1rem] py-3 font-mono text-[0.75rem] font-semibold tracking-[0.08em] uppercase transition-[filter,width] duration-150 [writing-mode:vertical-rl]',
                        current ? 'w-full' : 'w-[82%] brightness-[0.7] hover:w-full hover:brightness-100'
                      )}
                      style={{ backgroundColor: item.subject.color, color: inkOn(item.subject.color) }}
                    >
                      {routeLabel(item.subject)}
                    </Link>
                  )
                })}
              </nav>
            ) : null}
          </div>
        </div>

        {/* ------------------------------------------- plan and history */}
        <div className="flex min-w-0 flex-col gap-3 lg:col-span-5 lg:min-h-0 lg:gap-4">
          {outlook && outlook.remaining > 0 && !subject.isArchived ? (
            <WhatIf stats={stats} outlook={outlook} skips={planned} onChange={setSkips} />
          ) : null}

          <section
            aria-labelledby="history"
            className="paper panel flex min-w-0 flex-col px-4 pt-4 pb-2 md:px-6 md:pt-5 lg:min-h-0 lg:flex-1"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
              <h2 id="history" className="poster text-[1.375rem] md:text-[1.5rem]">
                History · {subjectRecords.length}
              </h2>
              <span className="flex gap-3 font-mono text-[0.6875rem] text-ink-muted uppercase">
                {(['present', 'absent', 'cancelled', 'holiday'] as const).map((status) => (
                  <span key={status} title={STATUS_LABELS[status]}>
                    {STATUS_LABELS[status].slice(0, 1)}
                    <span className="ml-1 font-semibold text-ink">{stats[status]}</span>
                  </span>
                ))}
              </span>
            </div>

            <div className="scroll-region scroll-fade -mx-1 min-h-0 flex-1 px-1">
              {subjectRecords.length === 0 ? (
                <div className="mt-4 mb-2">
                  <Empty
                    icon={<History size={18} />}
                    title="Nothing recorded"
                    text="Every class you mark appears here, newest first, and stays editable."
                  />
                </div>
              ) : (
                subjectRecords.map((record) => (
                  <HistoryRow
                    key={record.id}
                    record={record}
                    onChange={(status) =>
                      void setRecords([
                        {
                          subjectId: record.subjectId,
                          recordDate: record.recordDate,
                          sessionIndex: record.sessionIndex,
                          status
                        }
                      ])
                    }
                    onDelete={() => void removeRecord(record.id)}
                  />
                ))
              )}
            </div>
          </section>
        </div>
      </div>

      <Sheet open={editing} onClose={() => setEditing(false)} title="Edit subject">
        <SubjectForm
          initial={subject}
          submitLabel="Save changes"
          existingNames={subjects.map((item) => item.name)}
          onSubmit={async (draft: SubjectDraft) => {
            await updateSubject(subject.id, draft)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />

        <div className="mt-8 space-y-3 border-t border-line pt-6">
          <button
            type="button"
            className="btn-secondary w-full"
            onClick={() => {
              void updateSubject(subject.id, { isArchived: !subject.isArchived })
              setEditing(false)
            }}
          >
            {subject.isArchived ? (
              <>
                <ArchiveRestore size={16} /> Restore
              </>
            ) : (
              <>
                <Archive size={16} /> Archive
              </>
            )}
          </button>
          <p className="text-[0.8125rem] leading-relaxed text-ink-muted">
            Archiving keeps the history but removes the subject from your daily check-in and summary.
          </p>

          <button
            type="button"
            className="btn-danger w-full"
            onClick={() => {
              setEditing(false)
              setConfirmDelete(true)
            }}
          >
            <Trash2 size={16} /> Delete permanently
          </button>
        </div>
      </Sheet>

      <ConfirmDialog
        open={confirmDelete}
        destructive
        title={`Delete ${subject.name}?`}
        description={`This removes the subject and all ${stats.recorded} of its attendance ${
          stats.recorded === 1 ? 'record' : 'records'
        }. It cannot be undone — archiving is the reversible option.`}
        confirmLabel="Delete forever"
        requirePhrase="DELETE"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          await deleteSubject(subject.id)
          navigate('/subjects', { replace: true })
        }}
      />
    </>
  )
}

/** One sentence that says what the figures mean, in the order they matter. */
function explain({ subject, stats, outlook }: SubjectOutlook): string {
  const target = subject.targetPercentage
  const classes = (count: number) => `${count} ${count === 1 ? 'class' : 'classes'}`

  if (outlook) {
    const { remaining, canSkip, best } = outlook
    if (remaining === 0) {
      return stats.total === 0
        ? 'No classes left on the timetable this semester.'
        : `No classes left this semester. It finishes at ${stats.percentage}%.`
    }
    if (canSkip === null) {
      return `Even attending all ${classes(remaining)} left only reaches ${best}%, short of ${target}%. Every class you attend still lifts it.`
    }
    if (canSkip === 0) {
      return `Attend all ${classes(remaining)} left and you finish at ${best}%. Miss one and you fall below ${target}%.`
    }
    return `You can miss ${canSkip} of the ${classes(remaining)} left and still finish at ${target}%. Cancelled classes and holidays never count.`
  }

  if (stats.total === 0) return 'Mark a class to see how much room you have.'
  if (stats.bunkable !== null) {
    return stats.bunkable === 0
      ? `Exactly on target. One more absence drops you below ${target}%.`
      : `Miss your next ${stats.bunkable === 1 ? 'class' : classes(stats.bunkable)} and you are still at ${target}% or above. Add your semester dates to count the classes left.`
  }
  if (stats.comeback !== null) {
    return `Attend the next ${classes(stats.comeback)} in a row to reach ${target}%.`
  }
  return `A ${target}% target cannot be recovered once a class has been missed.`
}

function Figure({
  label,
  value,
  note,
  tone
}: {
  label: string
  value: string
  note?: string
  tone?: 'good' | 'bad'
}) {
  return (
    <div className="min-w-0 border-line not-first:border-l not-first:pl-3.5">
      <dt className="mono-label text-ink-faint">{label}</dt>
      <dd
        className={cn(
          'figure mt-2 flex flex-wrap items-baseline gap-x-1.5 text-[2.75rem]',
          tone === 'good' ? 'text-lime-deep' : tone === 'bad' ? 'text-coral-deep' : 'text-ink'
        )}
      >
        {/^\d+$/.test(value) ? <Odometer value={value} /> : value}
        {note ? <span className="font-sans text-[0.75rem] font-semibold text-ink-faint">{note}</span> : null}
      </dd>
    </div>
  )
}

const CHIP: Record<AttendanceStatus, string> = {
  present: 'bg-lime-wash text-lime-deep',
  absent: 'bg-coral-wash text-coral-deep',
  cancelled: 'bg-mist text-ink-muted',
  holiday: 'bg-violet-wash text-violet-deep'
}

function HistoryRow({
  record,
  onChange,
  onDelete
}: {
  record: AttendanceRecord
  onChange: (status: AttendanceStatus) => void
  onDelete: () => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3.5 text-left active:opacity-60"
      >
        <span className="min-w-0 flex-1 font-mono text-[0.875rem] font-medium tabular-nums">
          {format(keyToDate(record.recordDate), 'dd MMM yyyy')}
          <span className="ml-2 text-[0.75rem] text-ink-faint">
            {format(keyToDate(record.recordDate), 'EEE')}
          </span>
        </span>
        <span className={cn('chip', CHIP[record.status])}>
          {STATUS_LABELS[record.status]}
          {record.sessionIndex > 1 ? ` S${record.sessionIndex}` : ''}
        </span>
      </button>

      {open ? (
        <div className="flex flex-wrap items-center gap-2 pb-4">
          <div className="min-w-0 flex-1 basis-[15rem]">
            <StatusControl
              value={record.status}
              onChange={onChange}
              layoutId={record.id}
              label={`Status for ${record.recordDate}`}
            />
          </div>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete the record for ${record.recordDate}`}
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-coral-deep text-coral-deep active:scale-[0.96]"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ) : null}
    </div>
  )
}
