import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import { Archive, ArchiveRestore, ChevronLeft, History, Pencil, Trash2 } from '../components/Icons'
import { ClassTally } from '../components/ClassTally'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Empty } from '../components/Empty'
import { Meter, ZONE_STAMP } from '../components/Gauge'
import { Paper, SectionHead, StatRow, TabButton, type FigureTone } from '../components/Panel'
import { Sheet } from '../components/Sheet'
import { Stamp } from '../components/Stamp'
import { StatusControl } from '../components/StatusControl'
import { Booting } from '../components/Booting'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { attendanceStats, safetyZone } from '../lib/attendanceMath'
import { cn } from '../lib/cn'
import { keyToDate } from '../lib/date'
import { weeklyLoad } from '../lib/schedule'
import { useStore } from '../lib/store'
import {
  STATUS_LABELS,
  SUBJECT_TYPE_LABELS,
  WEEKDAY_LABELS,
  type AttendanceRecord,
  type AttendanceStatus
} from '../types'

import { SubjectCode, abbreviation } from '../components/SubjectCode'

export function SubjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { subjects, records, hydrated, updateSubject, deleteSubject, setRecords, removeRecord } = useStore()

  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const subject = subjects.find((item) => item.id === id)

  const subjectRecords = useMemo(
    () =>
      records
        .filter((record) => record.subjectId === id)
        .sort((a, b) =>
          a.recordDate === b.recordDate
            ? a.sessionIndex - b.sessionIndex
            : b.recordDate.localeCompare(a.recordDate)
        ),
    [id, records]
  )

  // Deciding before the first fetch lands would bounce a returning user away
  // from a subject that does exist.
  if (!hydrated) return <Booting />
  if (!subject) return <Navigate to="/subjects" replace />

  const stats = attendanceStats(subjectRecords, subject.targetPercentage)
  const zone = safetyZone(stats.percentage, subject.targetPercentage)
  const perWeek = weeklyLoad(subject)

  const margin: { value: string; caption: string; tone: FigureTone } =
    stats.percentage === null
      ? { value: '––', caption: '', tone: 'muted' }
      : stats.bunkable !== null
        ? {
            value: String(stats.bunkable),
            caption: 'spare',
            tone: stats.bunkable === 0 ? 'default' : 'good'
          }
        : stats.comeback !== null
          ? { value: String(stats.comeback), caption: 'needed', tone: 'bad' }
          : { value: '––', caption: 'unreachable', tone: 'bad' }

  const explanation =
    stats.percentage === null
      ? 'Mark a class to see how much room you have.'
      : stats.bunkable !== null
        ? stats.bunkable === 0
          ? `Exactly on target. One more absence drops you below ${subject.targetPercentage}%.`
          : `Miss your next ${stats.bunkable === 1 ? 'class' : `${stats.bunkable} classes`} and you are still at ${subject.targetPercentage}% or above. Cancellations and holidays don’t change your margin.`
        : stats.comeback !== null
          ? `Attend the next ${stats.comeback} ${stats.comeback === 1 ? 'class' : 'classes'} in a row to reach ${subject.targetPercentage}%.`
          : `A ${subject.targetPercentage}% target cannot be recovered once a class has been missed.`

  const meta = [
    subject.code,
    SUBJECT_TYPE_LABELS[subject.subjectType],
    perWeek > 0
      ? `${subject.schedule.map((item) => WEEKDAY_LABELS[item.weekday]).join(' ')} · ${perWeek}/wk`
      : 'No timetable set',
    subject.isArchived ? 'Archived' : null
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      <header className="px-2 pt-2 pb-6 md:px-0 md:pt-0 md:pb-8">
        <Link
          to="/subjects"
          className="inline-flex h-10 items-center gap-1 text-sm font-semibold text-snow-muted hover:text-snow"
        >
          <ChevronLeft size={18} />
          Subjects
        </Link>
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="poster text-[clamp(2rem,7vw,4rem)] [overflow-wrap:anywhere]">{subject.name}</h1>
            <p className="mt-3 text-sm font-medium text-snow-muted [overflow-wrap:anywhere]">
              <span
                aria-hidden
                className="mr-2 inline-block size-2.5"
                style={{ backgroundColor: subject.color }}
              />
              {meta}
            </p>
          </div>
          <Stamp
            text={SUBJECT_TYPE_LABELS[subject.subjectType]}
            tone={ZONE_STAMP[zone]}
            size={88}
            wideIcon
            icon={<SubjectCode label={abbreviation(subject)} />}
          />
        </div>
      </header>

      <Paper>
        <div className="lg:flex lg:items-start lg:gap-10">
          <div className="min-w-0 lg:sticky lg:top-5 lg:w-[26rem] lg:shrink-0">
            <div className="-mt-2 flex items-center justify-between">
              <h2 className="poster text-[2rem]">Standing</h2>
              <TabButton label={`Edit ${subject.name}`} onClick={() => setEditing(true)}>
                <Pencil size={17} />
              </TabButton>
            </div>
            <StatRow
              className="mt-3"
              size="lg"
              items={[
                {
                  label: 'Attendance',
                  value: stats.percentage === null ? '––' : String(stats.percentage),
                  suffix: '%',
                  tone: zone === 'danger' ? 'bad' : stats.percentage === null ? 'muted' : 'default'
                },
                { label: 'Margin', value: margin.value, note: margin.caption, tone: margin.tone },
                {
                  label: 'Classes',
                  value: String(stats.present),
                  suffix: `/ ${stats.total}`
                }
              ]}
            />

            <div className="mt-6">
              <Meter percentage={stats.percentage} target={subject.targetPercentage} zone={zone} />
              <p className="mt-2.5 flex justify-between text-[0.78rem] text-ink-muted">
                <span>
                  {stats.present}/{stats.total} counted
                </span>
                <span>target {subject.targetPercentage}%</span>
              </p>
            </div>

            <p className="mt-6 pixel-card bg-violet-wash px-5 py-4 text-[0.9rem] leading-relaxed font-semibold">
              {explanation}
            </p>

            <StatRow
              className="mt-6"
              items={(['present', 'absent', 'cancelled', 'holiday'] as const).map((status) => ({
                label: STATUS_LABELS[status],
                value: String(stats[status]),
                tone: 'default'
              }))}
            />
            {subjectRecords.length > 0 && (
              <div className="mt-6 pixel-card bg-night p-5 text-snow">
                <p className="mb-4 text-sm font-bold">Recent classes</p>
                <ClassTally records={subjectRecords} limit={40} />
                <div className="mt-4 flex flex-wrap gap-4 text-xs text-snow-muted">
                  <span>Check · present</span>
                  <span>Cross · absent</span>
                  <span>Dash · off</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-10 min-w-0 lg:mt-2 lg:flex-1">
            <SectionHead label={`History · ${subjectRecords.length}`} />

            {subjectRecords.length === 0 ? (
              <div className="mt-4">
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
          </div>
        </div>
      </Paper>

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
