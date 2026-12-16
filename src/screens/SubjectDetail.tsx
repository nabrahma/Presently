import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Archive, ArchiveRestore, ChevronLeft, History, Pencil, Trash2 } from '../components/Icons'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Empty } from '../components/Empty'
import { Odometer } from '../components/Odometer'
import { TabButton } from '../components/Panel'
import { SemesterStrip, StripLegend } from '../components/SemesterStrip'
import { Sheet } from '../components/Sheet'
import { StatusControl } from '../components/StatusControl'
import { Booting } from '../components/Booting'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { VerdictChip } from '../components/Verdict'
import { WhatIf } from '../components/WhatIf'
import { cn } from '../lib/cn'
import { keyToDate } from '../lib/date'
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
  const { byId } = useOutlooks()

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
  // The what-if starts at zero, so the strip shows the plain forecast until
  // someone actually spends a skip on it.
  const planned = skips ?? 0

  const meta = [
    subject.code,
    SUBJECT_TYPE_LABELS[subject.subjectType],
    perWeek > 0
      ? `${subject.schedule.map((item) => WEEKDAY_LABELS[item.weekday]).join(' ')}, ${perWeek} a week`
      : 'No timetable set',
    subject.isArchived ? 'Archived' : null
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <header className="px-1 pt-1 pb-5 md:px-0 md:pb-7">
        <Link
          to="/subjects"
          className="-ml-1 inline-flex h-10 items-center gap-1 text-sm font-semibold text-snow-muted hover:text-snow"
        >
          <ChevronLeft size={16} />
          Subjects
        </Link>
        <p className="mt-2 flex items-center gap-2 text-[0.85rem] font-semibold text-snow-muted [overflow-wrap:anywhere]">
          <span aria-hidden className="size-2.5 shrink-0" style={{ backgroundColor: subject.color }} />
          {meta}
        </p>
        <h1 className="poster mt-2 text-[clamp(2rem,8.5vw,3.75rem)] [overflow-wrap:anywhere]">{subject.name}</h1>
      </header>

      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-5">
        <div className="min-w-0 space-y-3 lg:sticky lg:top-3">
          {/* The scoreboard: where the subject stands, and what is left. */}
          <section aria-label="Standing" className="pixel-panel bg-night-raised px-4 pt-4 pb-5 md:px-6 md:pt-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[0.85rem] font-semibold text-snow-muted">Attendance now</h2>
              <div className="flex items-center gap-2">
                {!subject.isArchived ? <VerdictChip verdict={verdict} /> : null}
                <TabButton label={`Edit ${subject.name}`} onClick={() => setEditing(true)} tone="snow">
                  <Pencil size={16} />
                </TabButton>
              </div>
            </div>

            <p
              className={cn(
                'figure mt-3 flex items-baseline text-[clamp(5rem,24vw,7.5rem)]',
                stats.total === 0 ? 'text-snow-faint' : below ? 'text-coral' : 'text-snow'
              )}
            >
              <Odometer value={stats.percentage === null ? '–' : String(stats.percentage)} rollIn />
              <span className="ml-1 text-[0.4em]">%</span>
              <span className="ml-auto self-end pb-[0.12em] font-sans text-[0.8rem] font-semibold text-snow-faint">
                {stats.present} of {stats.total} attended, target {target}%
              </span>
            </p>

            <dl className="mt-4 grid grid-cols-3 border-t border-night-line pt-3.5">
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

            <p className="mt-4 text-[0.92rem] leading-relaxed text-snow-muted">
              {explain(entry)}
            </p>

            <SemesterStrip
              records={entry.records}
              outlook={outlook}
              preview={outlook ? planned : undefined}
              size="lg"
              animateIn
              className="mt-5"
            />
            <StripLegend className="mt-3.5" />
          </section>

          {outlook && outlook.remaining > 0 && !subject.isArchived ? (
            <WhatIf stats={stats} outlook={outlook} skips={planned} onChange={setSkips} />
          ) : null}

          <dl className="grid grid-cols-4 pixel-panel bg-night-raised px-4 py-3.5 md:px-6">
            {(['present', 'absent', 'cancelled', 'holiday'] as const).map((status) => (
              <div key={status} className="min-w-0">
                <dt className="truncate text-[0.72rem] font-semibold text-snow-faint">{STATUS_LABELS[status]}</dt>
                <dd className="figure mt-1 text-[1.7rem] text-snow">{stats[status]}</dd>
              </div>
            ))}
          </dl>
        </div>

        <section aria-labelledby="history" className="paper pixel-panel min-w-0 px-4 pt-3 pb-3 md:px-6 md:pt-5">
          <h2 id="history" className="poster border-b border-line pb-2.5 text-[1.35rem] md:text-[1.6rem]">
            History · {subjectRecords.length}
          </h2>

          {subjectRecords.length === 0 ? (
            <div className="mt-4 mb-2">
              <Empty
                icon={<History size={18} />}
                title="Nothing recorded"
                text="Every class you mark appears here, newest first, and stays editable."
              />
            </div>
          ) : (
            <div>
              {subjectRecords.map((record) => (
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
              ))}
            </div>
          )}
        </section>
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
          <p className="text-[0.8rem] leading-relaxed text-ink-muted">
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
      return `Even attending all ${classes(remaining)} left only reaches ${best}%, short of ${target}%. Every one you attend still raises it.`
    }
    if (canSkip === 0) {
      return `Attend all ${classes(remaining)} left and you finish at ${best}%. Missing any one of them drops you below ${target}%.`
    }
    return `Of the ${classes(remaining)} left, you can miss ${canSkip} and still finish at ${target}% or above. Cancelled classes and holidays never count against you.`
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
    <div className="min-w-0 border-night-line not-first:border-l not-first:pl-3.5">
      <dt className="text-[0.75rem] font-semibold text-snow-faint">{label}</dt>
      <dd
        className={cn(
          'figure mt-1.5 flex flex-wrap items-baseline gap-x-1.5 text-[2.5rem]',
          tone === 'good' ? 'text-lime' : tone === 'bad' ? 'text-coral' : 'text-snow'
        )}
      >
        {/^\d+$/.test(value) ? <Odometer value={value} /> : value}
        {note ? <span className="font-sans text-[0.72rem] font-semibold text-snow-faint">{note}</span> : null}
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
        <span className="min-w-0 flex-1 text-[0.95rem] font-bold tracking-[-0.01em] tabular-nums">
          {format(keyToDate(record.recordDate), 'dd MMM yyyy')}
          <span className="ml-2 text-[0.78rem] font-normal text-ink-faint">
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
            className="ml-auto grid h-12 w-12 shrink-0 place-items-center border-2 border-coral text-coral-deep active:opacity-60"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ) : null}
    </div>
  )
}
