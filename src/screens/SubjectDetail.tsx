import { useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { format } from 'date-fns'
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  ChevronLeft,
  FlaskConical,
  History,
  Pencil,
  Trash2,
  Users
} from 'lucide-react'
import { ClayTally } from '../components/Clay'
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
  type AttendanceStatus,
  type SubjectType
} from '../types'

const TYPE_ICON: Record<SubjectType, ReactNode> = {
  lecture: <BookOpen size={20} strokeWidth={2} />,
  lab: <FlaskConical size={20} strokeWidth={2} />,
  tutorial: <Users size={20} strokeWidth={2} />
}

export function SubjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { subjects, records, hydrated, updateSubject, deleteSubject, setRecords, removeRecord } =
    useStore()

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
          : `Miss your next ${stats.bunkable === 1 ? 'class' : `${stats.bunkable} classes`} and you are still at ${subject.targetPercentage}% or above. Attending raises this; cancellations and holidays never change it.`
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
      {/* The black field: every class so far, as an object. */}
      <section className="relative px-2 pb-14 md:px-0">
        <Link
          to="/subjects"
          className="inline-flex h-9 items-center gap-1 text-[0.92rem] font-semibold text-snow-muted active:opacity-60"
        >
          <ChevronLeft size={18} strokeWidth={2.4} />
          Subjects
        </Link>

        <div className="mt-5 min-h-[7.5rem]">
          {subjectRecords.length > 0 ? (
            <ClayTally records={subjectRecords} limit={40} />
          ) : (
            <p className="max-w-[16rem] text-[0.95rem] leading-snug text-snow-muted italic">
              Every class you mark lands here, one sphere at a time.
            </p>
          )}
        </div>

        <Stamp
          text={SUBJECT_TYPE_LABELS[subject.subjectType]}
          tone={ZONE_STAMP[zone]}
          size={96}
          icon={TYPE_ICON[subject.subjectType]}
          className="absolute -bottom-9 left-3 z-20 md:left-1"
        />
      </section>

      {/* The margin and its history sit side by side once there is room, so
          the number stays in view while the history is scrolled. */}
      <Paper
        tab={
          <TabButton label={`Edit ${subject.name}`} onClick={() => setEditing(true)}>
            <Pencil size={17} strokeWidth={2.4} />
          </TabButton>
        }
        bodyClassName="pt-16 md:pt-16"
      >
        <div className="lg:flex lg:items-start lg:gap-10">
          <div className="min-w-0 lg:sticky lg:top-0 lg:w-[26rem] lg:shrink-0">
            <p className="text-[0.82rem] text-ink-muted italic">
              <span
                aria-hidden
                className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                style={{ backgroundColor: subject.color }}
              />
              {meta}
            </p>
            <h1 className="display mt-2.5 text-[2.3rem] break-words md:text-[2.7rem]">{subject.name}</h1>

            <StatRow
              className="mt-6"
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
              <p className="mt-2.5 flex justify-between text-[0.78rem] text-ink-muted italic">
                <span>
                  {stats.present}/{stats.total} counted
                </span>
                <span>target {subject.targetPercentage}%</span>
              </p>
            </div>

            <p className="mt-6 rounded-card border-[1.5px] border-ink px-5 py-4 text-[0.9rem] leading-relaxed">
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
          </div>

          <div className="mt-10 min-w-0 lg:mt-0 lg:flex-1">
            <SectionHead label={`History · ${subjectRecords.length}`} />

            {subjectRecords.length === 0 ? (
              <div className="mt-4">
                <Empty
                  icon={<History size={18} strokeWidth={2} />}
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
          <p className="text-[0.8rem] leading-relaxed text-ink-muted italic">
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
          <span className="ml-2 text-[0.78rem] font-normal text-ink-faint italic">
            {format(keyToDate(record.recordDate), 'EEE')}
          </span>
        </span>
        <span className={cn('chip', CHIP[record.status])}>
          {STATUS_LABELS[record.status]}
          {record.sessionIndex > 1 ? ` S${record.sessionIndex}` : ''}
        </span>
      </button>

      {open ? (
        <div className="flex items-center gap-2 pb-4">
          <div className="min-w-0 flex-1">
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
            className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-[1.5px] border-coral text-coral-deep active:opacity-60"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ) : null}
    </div>
  )
}
