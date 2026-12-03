import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, ArrowUpRight, Layers, Plus } from 'lucide-react'
import { ClayTally } from '../components/Clay'
import { Empty } from '../components/Empty'
import { Meter } from '../components/Gauge'
import { Hero } from '../components/Hero'
import { Paper, TabButton, figureTone } from '../components/Panel'
import { Sheet } from '../components/Sheet'
import { Stamp } from '../components/Stamp'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { attendanceStats, safetyZone } from '../lib/attendanceMath'
import { cn } from '../lib/cn'
import { useStore } from '../lib/store'
import { SUBJECT_TYPE_LABELS, type AttendanceRecord, type Subject } from '../types'

export function Subjects() {
  const { subjects, records, profile, addSubject } = useStore()
  const [adding, setAdding] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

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
      <div className="px-2 md:px-0">
        <Hero
          title="Subjects"
          lines={[{ text: 'Every', light: true }, { text: 'subject' }]}
          eyebrow={`${activeCount} active${archivedCount > 0 ? ` · ${archivedCount} archived` : ''}`}
          aside={<Stamp text="Subjects" tone="violet" size={92} icon={<Layers size={20} strokeWidth={2} />} />}
        />
      </div>

      <Paper
        tab={
          <TabButton label="Add a subject" onClick={() => setAdding(true)}>
            <Plus size={20} strokeWidth={2.6} />
          </TabButton>
        }
      >
        {/* Text tabs split by hairlines, the active one in the violet italic. */}
        <div role="tablist" aria-label="Subject filter" className="mb-6 flex items-center pr-16">
          {(
            [
              [false, 'Active', activeCount],
              [true, 'Archived', archivedCount]
            ] as const
          ).map(([key, label, count], index) => (
            <button
              key={label}
              role="tab"
              type="button"
              aria-selected={showArchived === key}
              onClick={() => setShowArchived(key)}
              className={cn(
                'flex items-baseline gap-1.5 text-[1.05rem] transition-colors',
                index > 0 && 'ml-4 border-l border-line pl-4',
                showArchived === key
                  ? 'font-semibold text-violet-deep italic'
                  : 'font-semibold text-ink hover:text-ink-muted'
              )}
            >
              {label}
              <span className="text-[0.78rem] font-normal text-ink-faint not-italic tabular-nums">{count}</span>
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <Empty
            icon={showArchived ? <Archive size={18} strokeWidth={2} /> : <Layers size={18} strokeWidth={2} />}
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
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((subject) => (
              <SubjectTile
                key={subject.id}
                subject={subject}
                records={recordsBySubject.get(subject.id) ?? []}
              />
            ))}
          </div>
        )}
      </Paper>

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

/**
 * A subject as an object on a black card: its percentage large, its recent
 * classes as clay, its standing against the target as a bar. The name and
 * margin sit beneath on the paper, like a caption under a work on a wall.
 */
function SubjectTile({ subject, records }: { subject: Subject; records: AttendanceRecord[] }) {
  const stats = attendanceStats(records, subject.targetPercentage)
  const zone = safetyZone(stats.percentage, subject.targetPercentage)

  const margin =
    stats.total === 0
      ? 'no classes yet'
      : stats.bunkable !== null
        ? `${stats.bunkable} spare`
        : stats.comeback === null
          ? 'unreachable'
          : `attend ${stats.comeback}`

  return (
    <Link to={`/subjects/${subject.id}`} className="group block min-w-0">
      <div
        className={cn(
          'relative flex aspect-[4/5] flex-col justify-between overflow-hidden rounded-card bg-night p-3.5 text-snow',
          'transition-transform duration-200 group-active:scale-[0.98] md:group-hover:-translate-y-0.5',
          subject.isArchived && 'opacity-70'
        )}
      >
        <div className="flex items-center gap-2">
          <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subject.color }} />
          <span className="min-w-0 flex-1 truncate text-[0.74rem] text-snow-muted italic">
            {SUBJECT_TYPE_LABELS[subject.subjectType]}
          </span>
          <ArrowUpRight size={16} className="shrink-0 text-snow-faint transition-colors group-hover:text-snow" />
        </div>

        <div>
          <p className={cn('figure text-[2.3rem]', figureTone(zone === 'danger' ? 'bad' : zone === 'safe' ? 'good' : 'default', true))}>
            {stats.percentage === null ? '––' : stats.percentage}
            <span className="text-[0.45em] font-normal text-snow-muted italic">%</span>
          </p>
          <ClayTally records={records} limit={10} size="sm" className="mt-3 min-h-3.5" />
        </div>

        <Meter percentage={stats.percentage} target={subject.targetPercentage} zone={zone} surface="night" />
      </div>

      <div className="mt-2.5 px-1">
        <p className="truncate text-[0.98rem] font-extrabold tracking-[-0.025em] text-ink">
          {subject.code || subject.name}
        </p>
        <p className="mt-0.5 truncate text-[0.78rem] text-ink-muted italic">
          <span className="font-semibold text-ink not-italic tabular-nums">
            {stats.total === 0 ? '—' : `${stats.present}/${stats.total}`}
          </span>
          {` · ${margin}`}
        </p>
      </div>
    </Link>
  )
}
