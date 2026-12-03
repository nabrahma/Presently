import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Check, ChevronRight, Download, Eraser, LogOut, Plus, Smartphone, Trash2, UserRound } from 'lucide-react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Hero } from '../components/Hero'
import { DataRow, HeadAction, Paper, SectionHead, StatRow } from '../components/Panel'
import { Sheet } from '../components/Sheet'
import { Stamp } from '../components/Stamp'
import { TermForm } from '../components/TermForm'
import { instituteCalendar, presetDraft, suggestPreset } from '../lib/academicCalendar'
import { buildCsv, downloadCsv } from '../lib/csv'
import { cn } from '../lib/cn'
import { formatRange, todayKey } from '../lib/date'
import { createId } from '../lib/storage'
import { useStore } from '../lib/store'
import { marksOnDaysOff, termName, termPhase, type TermDraft } from '../lib/term'
import { useInstallPrompt } from '../lib/useInstallPrompt'
import { useTodayKey } from '../lib/useTodayKey'
import {
  BRANCHES,
  MAX_SEMESTER,
  MAX_TARGET,
  MIN_SEMESTER,
  MIN_TARGET,
  type Term
} from '../types'

const PHASE_LABEL = { current: 'Now', upcoming: 'Next', ended: 'Ended' } as const

const PHASE_CHIP = {
  current: 'bg-lime text-night',
  upcoming: 'bg-violet-wash text-violet-deep',
  ended: 'bg-mist text-ink-muted'
} as const

export function Settings() {
  const navigate = useNavigate()
  const {
    profile,
    subjects,
    records,
    email,
    isDemo,
    cloud,
    saveProfile,
    saveTerms,
    updateSubject,
    removeRecords,
    clearAllData,
    signOut
  } = useStore()
  const { canInstall, installed, install } = useInstallPrompt()
  const today = useTodayKey()
  const [searchParams, setSearchParams] = useSearchParams()

  /* --- semesters --------------------------------------------------------- */

  const terms = useMemo(() => profile?.terms ?? [], [profile])
  const presets = useMemo(() => instituteCalendar(today), [today])
  const active = useMemo(() => subjects.filter((subject) => !subject.isArchived), [subjects])

  // Kept apart from `open` so the form stays rendered while the sheet closes.
  const [termSheetOpen, setTermSheetOpen] = useState(false)
  const [editingTerm, setEditingTerm] = useState<Term | null>(null)
  const [termFormKey, setTermFormKey] = useState(0)

  const openTerm = (term: Term | null) => {
    setEditingTerm(term)
    setTermFormKey((value) => value + 1)
    setTermSheetOpen(true)
  }

  // Prompts elsewhere in the app link here with the add form already open.
  useEffect(() => {
    if (searchParams.get('semester') !== 'new') return
    openTerm(null)
    setSearchParams(
      (params) => {
        params.delete('semester')
        return params
      },
      { replace: true }
    )
  }, [searchParams, setSearchParams])

  const suggestion = useMemo(() => suggestPreset(presets, terms, today), [presets, terms, today])

  // Subjects that already have attendance belong to an earlier semester, so a
  // new one starting in the future most likely replaces them.
  const activeHaveHistory = useMemo(() => {
    const ids = new Set(active.map((subject) => subject.id))
    return records.some((record) => ids.has(record.subjectId))
  }, [active, records])

  const saveTerm = async (draft: TermDraft, { archive }: { archive: boolean }) => {
    const term: Term = { ...draft, id: editingTerm?.id ?? createId() }
    const next = editingTerm
      ? terms.map((item) => (item.id === term.id ? term : item))
      : [...terms, term]

    await saveTerms(next)

    const archived = archive ? active : []
    for (const subject of archived) await updateSubject(subject.id, { isArchived: true })

    setTermSheetOpen(false)
    if (archived.length > 0) {
      toast.success(`${termName(term)} added`, {
        description: `${archived.length} ${archived.length === 1 ? 'subject' : 'subjects'} archived`,
        action: { label: 'Add subjects', onClick: () => navigate('/subjects') }
      })
    } else {
      toast.success(editingTerm ? 'Semester updated' : `${termName(term)} added`)
    }
  }

  /* --- marks on days off ------------------------------------------------- */

  // Left over from before the semester dates were known, when the check-in
  // offered classes on breaks and in the vacation and H or C kept them from
  // counting.
  const strayMarks = useMemo(() => marksOnDaysOff(records, terms), [records, terms])
  const [confirmTidy, setConfirmTidy] = useState(false)

  const tidyMarks = async () => {
    const count = strayMarks.length
    await removeRecords(strayMarks.map((record) => record.id))
    setConfirmTidy(false)
    toast.success(`Cleared ${count} ${count === 1 ? 'mark' : 'marks'}`)
  }

  const removeTerm = async () => {
    if (!editingTerm) return
    await saveTerms(terms.filter((item) => item.id !== editingTerm.id))
    setTermSheetOpen(false)
    toast.success(`${termName(editingTerm)} removed`)
  }

  const [branch, setBranch] = useState(profile?.branch ?? BRANCHES[0])
  const [semester, setSemester] = useState(String(profile?.semester ?? 1))
  const [target, setTarget] = useState(String(profile?.defaultTargetPercentage ?? 75))
  const [saving, setSaving] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [confirmWipe, setConfirmWipe] = useState(false)

  const parsedSemester = Number(semester)
  const parsedTarget = Number(target)
  const valid =
    Number.isFinite(parsedSemester) &&
    parsedSemester >= MIN_SEMESTER &&
    parsedSemester <= MAX_SEMESTER &&
    Number.isFinite(parsedTarget) &&
    parsedTarget >= MIN_TARGET &&
    parsedTarget <= MAX_TARGET

  const dirty =
    branch !== profile?.branch ||
    parsedSemester !== profile?.semester ||
    parsedTarget !== profile?.defaultTargetPercentage

  const save = async () => {
    if (!valid || saving) return
    setSaving(true)
    try {
      await saveProfile({
        branch,
        semester: parsedSemester,
        defaultTargetPercentage: parsedTarget,
        fullName: profile?.fullName,
        onboarded: true
      })
      toast.success('Saved')
    } finally {
      setSaving(false)
    }
  }

  const exportData = () => {
    if (records.length === 0) {
      toast.info('Nothing to export yet')
      return
    }
    downloadCsv(buildCsv({ subjects, records }), `presently-${todayKey()}.csv`)
    toast.success(`Exported ${records.length} records`)
  }

  return (
    <>
      <div className="px-2 md:px-0">
        <Hero
          title="Settings"
          lines={[{ text: 'Make it', light: true }, { text: 'yours' }]}
          eyebrow={isDemo ? 'Demo session' : (email ?? 'This device')}
          aside={<Stamp text="Profile" tone="lime" size={92} icon={<UserRound size={20} strokeWidth={2} />} />}
        >
          <StatRow
            surface="night"
            className="mt-7"
            items={[
              { label: 'Subjects', value: String(subjects.length) },
              { label: 'Records', value: String(records.length) },
              { label: 'Semesters', value: String(terms.length) }
            ]}
          />
        </Hero>
      </div>

      <Paper>
        {/* Two independent groups, so they sit side by side rather than making
            a wide screen scroll for no reason. */}
        <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
          <div>
            <SectionHead label="Defaults" />

            <div className="mt-5 space-y-5">
              <div>
                <label className="field-label" htmlFor="settings-branch">
                  Branch
                </label>
                <select
                  id="settings-branch"
                  className="field"
                  value={branch}
                  onChange={(event) => setBranch(event.target.value)}
                >
                  {/* A value stored by an older release may not be in the list. */}
                  {(BRANCHES.includes(branch) ? BRANCHES : [branch, ...BRANCHES]).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label" htmlFor="settings-semester">
                    Semester
                  </label>
                  <input
                    id="settings-semester"
                    className="field"
                    type="number"
                    inputMode="numeric"
                    min={MIN_SEMESTER}
                    max={MAX_SEMESTER}
                    value={semester}
                    onChange={(event) => setSemester(event.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="settings-target">
                    Target %
                  </label>
                  <input
                    id="settings-target"
                    className="field"
                    type="number"
                    inputMode="numeric"
                    min={MIN_TARGET}
                    max={MAX_TARGET}
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                  />
                </div>
              </div>

              <p className="text-[0.82rem] leading-relaxed text-ink-muted italic">
                Every subject is held to its own target. This one is the starting point for new
                subjects; existing subjects keep theirs.
              </p>

              {!valid ? (
                <p role="alert" className="text-[0.82rem] font-semibold text-coral-deep">
                  Semester must be {MIN_SEMESTER}–{MAX_SEMESTER} and target {MIN_TARGET}–{MAX_TARGET}.
                </p>
              ) : null}

              <button
                type="button"
                className={cn('w-full', dirty && valid ? 'btn-primary' : 'btn-secondary')}
                disabled={!valid || !dirty || saving}
                onClick={() => void save()}
              >
                {saving ? 'Saving' : dirty ? 'Save' : 'Saved'}
              </button>
            </div>

            <div className="mt-10">
              <SectionHead
                label="Semesters"
                action={
                  <HeadAction onClick={() => openTerm(null)}>
                    <Plus size={14} strokeWidth={2.6} />
                    Add
                  </HeadAction>
                }
              />

              {terms.length === 0 ? (
                <p className="py-4 text-[0.86rem] leading-relaxed text-ink-muted italic">
                  No dates yet, so every week on your timetable counts as a class week: breaks, exam
                  weeks and vacations included.
                </p>
              ) : (
                [...terms].reverse().map((term) => {
                  const phase = termPhase(term, today)
                  const breakCount = term.breaks.length
                  return (
                    <DataRow key={term.id} onClick={() => openTerm(term)} className="hover-row rounded-2xl md:px-2">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[1.02rem] font-extrabold tracking-[-0.025em]">
                          {termName(term)}
                        </span>
                        <span className="mt-1 block truncate text-[0.8rem] text-ink-muted italic">
                          {formatRange(term.start, term.end)}
                          {breakCount > 0 ? ` · ${breakCount} ${breakCount === 1 ? 'break' : 'breaks'}` : ''}
                          {term.estimated ? ' · estimated' : ''}
                        </span>
                      </span>
                      <span className={cn('chip', PHASE_CHIP[phase])}>{PHASE_LABEL[phase]}</span>
                      <ChevronRight size={16} className="shrink-0 text-ink-faint" />
                    </DataRow>
                  )
                })
              )}

              {strayMarks.length > 0 ? (
                <ActionRow
                  icon={<Eraser size={17} strokeWidth={2} />}
                  title={`Clear ${strayMarks.length} ${strayMarks.length === 1 ? 'mark' : 'marks'} on days off`}
                  detail="Holidays and cancellations marked in a break or after a semester ended"
                  onClick={() => setConfirmTidy(true)}
                />
              ) : null}
            </div>
          </div>

          <div className="mt-10 lg:mt-0">
            <SectionHead label="Data" />

            <ActionRow
              icon={<Download size={17} strokeWidth={2} />}
              title="Export CSV"
              detail={`${records.length} ${records.length === 1 ? 'record' : 'records'} · ${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'}`}
              onClick={exportData}
            />

            {canInstall ? (
              <ActionRow
                icon={<Smartphone size={17} strokeWidth={2} />}
                title="Install app"
                detail="Add to your home screen"
                onClick={() => void install()}
              />
            ) : installed ? (
              <DataRow className="py-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-lime text-night">
                  <Check size={17} strokeWidth={2.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.98rem] font-bold tracking-[-0.015em]">Installed</p>
                  <p className="mt-0.5 text-[0.8rem] text-ink-muted italic">Running as an app</p>
                </div>
              </DataRow>
            ) : null}

            {cloud && !isDemo ? (
              <ActionRow
                icon={<LogOut size={17} strokeWidth={2} />}
                title="Sign out"
                detail="Also clears this device's cached copy"
                onClick={() => setConfirmSignOut(true)}
              />
            ) : null}

            <ActionRow
              icon={<Trash2 size={17} strokeWidth={2} />}
              title={isDemo ? 'Leave demo' : 'Delete everything'}
              detail={
                isDemo
                  ? 'Clear the sample data'
                  : cloud
                    ? 'Removes every subject and record from your account'
                    : 'Removes every subject and record from this device'
              }
              destructive
              onClick={() => setConfirmWipe(true)}
            />

            <p className="mt-8 text-[0.82rem] text-ink-faint italic">
              Only present and absent count. Cancellations and holidays never move a number.
            </p>
          </div>
        </div>
      </Paper>

      <Sheet
        open={termSheetOpen}
        onClose={() => setTermSheetOpen(false)}
        title={editingTerm ? 'Edit semester' : 'Add semester'}
        description={
          editingTerm ? undefined : 'Classes appear only between these dates, and never in a break.'
        }
      >
        <TermForm
          key={termFormKey}
          initial={editingTerm ?? (suggestion ? presetDraft(suggestion) : undefined)}
          others={terms.filter((item) => item.id !== editingTerm?.id)}
          presets={editingTerm ? [] : presets}
          today={today}
          archivable={editingTerm ? 0 : active.length}
          archiveByDefault={activeHaveHistory}
          submitLabel={editingTerm ? 'Save changes' : 'Add semester'}
          onSubmit={saveTerm}
          onCancel={() => setTermSheetOpen(false)}
        />

        {editingTerm ? (
          <div className="mt-8 border-t border-line pt-6">
            <button type="button" className="btn-danger w-full" onClick={() => void removeTerm()}>
              <Trash2 size={16} /> Remove semester
            </button>
            <p className="mt-3 text-[0.8rem] leading-relaxed text-ink-muted italic">
              Only the dates go. Attendance you marked in this semester stays.
            </p>
          </div>
        ) : null}
      </Sheet>

      <ConfirmDialog
        open={confirmTidy}
        title={`Clear ${strayMarks.length} ${strayMarks.length === 1 ? 'mark' : 'marks'}?`}
        description="These holiday and cancelled marks fall on days your semesters say had no classes. They never counted, so no percentage changes. Present and absent marks are kept, along with holidays on days that did have classes."
        confirmLabel="Clear marks"
        onCancel={() => setConfirmTidy(false)}
        onConfirm={tidyMarks}
      />

      <ConfirmDialog
        open={confirmSignOut}
        title="Sign out?"
        description="Your attendance stays in your account. The copy cached on this device is removed so nobody else can read it."
        confirmLabel="Sign out"
        onCancel={() => setConfirmSignOut(false)}
        onConfirm={async () => {
          await signOut()
          navigate('/auth', { replace: true })
        }}
      />

      <ConfirmDialog
        open={confirmWipe}
        destructive
        title={isDemo ? 'Leave the demo?' : 'Delete everything?'}
        description={
          isDemo
            ? 'The sample subjects and records will be removed.'
            : `This permanently removes ${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'} and ${records.length} attendance ${records.length === 1 ? 'record' : 'records'}${cloud ? ' from your account and every device' : ''}. Export first if you want a copy.`
        }
        confirmLabel={isDemo ? 'Leave demo' : 'Delete everything'}
        requirePhrase={isDemo ? undefined : 'DELETE'}
        onCancel={() => setConfirmWipe(false)}
        onConfirm={async () => {
          await clearAllData()
          setConfirmWipe(false)
          toast.success(isDemo ? 'Demo cleared' : 'Deleted')
          navigate(isDemo ? '/auth' : '/onboarding', { replace: true })
        }}
      />
    </>
  )
}

function ActionRow({
  icon,
  title,
  detail,
  onClick,
  destructive = false
}: {
  icon: ReactNode
  title: string
  detail: string
  onClick: () => void
  destructive?: boolean
}) {
  return (
    <DataRow onClick={onClick} className="hover-row rounded-2xl py-4 md:px-2">
      <span
        className={cn(
          'grid h-11 w-11 shrink-0 place-items-center rounded-full',
          destructive ? 'bg-coral-wash text-coral-deep' : 'bg-mist text-ink'
        )}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[0.98rem] font-bold tracking-[-0.015em]', destructive && 'text-coral-deep')}>
          {title}
        </span>
        <span className="mt-0.5 block text-[0.8rem] leading-snug text-ink-muted italic">{detail}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-ink-faint" />
    </DataRow>
  )
}
