import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Check, ChevronLeft, Rocket, Trash2 } from 'lucide-react'
import { Booting } from '../components/Booting'
import { Hero, LoopArrow, type HeroLine } from '../components/Hero'
import { Paper } from '../components/Panel'
import { Wordmark } from '../components/Shell'
import { Stamp } from '../components/Stamp'
import { SubjectForm, type SubjectDraft } from '../components/SubjectForm'
import { TermForm } from '../components/TermForm'
import { currentOrNext, instituteCalendar, presetDraft } from '../lib/academicCalendar'
import { formatRange } from '../lib/date'
import { weeklyLoad } from '../lib/schedule'
import { createId } from '../lib/storage'
import { useStore } from '../lib/store'
import { termName, type TermDraft } from '../lib/term'
import { useTodayKey } from '../lib/useTodayKey'
import {
  BRANCHES,
  MAX_SEMESTER,
  MAX_TARGET,
  MIN_SEMESTER,
  MIN_TARGET,
  WEEKDAY_LABELS,
  type Subject
} from '../types'

const STEPS = 3

export function Onboarding() {
  const navigate = useNavigate()
  const { profile, userId, cloud, hydrated, isDemo, saveProfile, addSubject } = useStore()

  const [step, setStep] = useState(1)
  const [branch, setBranch] = useState(profile?.branch ?? BRANCHES[0])
  const [semester, setSemester] = useState(String(profile?.semester ?? 1))
  const [target, setTarget] = useState(String(profile?.defaultTargetPercentage ?? 75))
  const [drafts, setDrafts] = useState<SubjectDraft[]>([])
  const [busy, setBusy] = useState(false)

  const today = useTodayKey()
  const presets = useMemo(() => instituteCalendar(today), [today])
  /** Undefined until the dates step is answered; null when it was skipped. */
  const [term, setTerm] = useState<TermDraft | null | undefined>(undefined)
  const [termFormKey, setTermFormKey] = useState(0)

  if (!hydrated) return <Booting />
  // Setup writes to an account, so it needs one. This route used to be open,
  // which let people build a timetable that was never saved anywhere.
  if (cloud && !userId && !isDemo) return <Navigate to="/auth" replace />

  const parsedSemester = Number(semester)
  const parsedTarget = Number(target)
  const detailsValid =
    Number.isFinite(parsedSemester) &&
    parsedSemester >= MIN_SEMESTER &&
    parsedSemester <= MAX_SEMESTER &&
    Number.isFinite(parsedTarget) &&
    parsedTarget >= MIN_TARGET &&
    parsedTarget <= MAX_TARGET

  const finish = async () => {
    if (busy) return
    setBusy(true)
    try {
      await saveProfile({
        branch,
        semester: parsedSemester,
        defaultTargetPercentage: parsedTarget,
        onboarded: true,
        terms: term ? [{ ...term, id: createId() }] : []
      })
      // Sequential so each subject's schedule lands with it, and a failure
      // part-way through does not leave a half-written timetable.
      for (const draft of drafts) await addSubject(draft)
      navigate('/', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  const heading = HEADINGS[step - 1]

  return (
    <div className="scroll-region h-full">
      <div
        className="mx-auto flex min-h-full w-full max-w-[30rem] flex-col px-3"
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, env(safe-area-inset-bottom))'
        }}
      >
        <div className="mb-8 px-2">
          <div className="mb-4 flex items-center justify-between">
            <Wordmark />
            <span className="text-[0.85rem] text-snow-muted italic">
              Step {step}/{STEPS}
            </span>
          </div>
          {/* One segment per step, filled as each is passed. */}
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: STEPS }, (_, index) => (
              <div key={index} className="h-1 overflow-hidden rounded-full bg-night-line">
                <motion.div
                  className="h-full rounded-full bg-lime"
                  initial={false}
                  animate={{ width: index < step ? '100%' : '0%' }}
                  transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="relative px-2">
          <Hero title={heading.title} lines={heading.lines} max={3.6} eyebrow={heading.eyebrow} />
          {step === 1 ? (
            <>
              <LoopArrow className="pointer-events-none absolute right-24 bottom-1 h-[4.5rem] w-14 text-snow md:right-28" />
              <Stamp
                text="Start"
                tone="violet"
                size={88}
                icon={<Rocket size={19} strokeWidth={2} />}
                className="absolute right-2 -bottom-9 z-20"
              />
            </>
          ) : null}
        </div>

        <Paper className="flex-1" bodyClassName={step === 1 ? 'pt-14' : undefined}>
          {step === 1 ? (
            <section>
              <p className="text-[0.92rem] leading-relaxed text-ink-muted">
                Used only to set sensible defaults. All of it can change later.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="field-label" htmlFor="onboard-branch">
                    Branch
                  </label>
                  <select
                    id="onboard-branch"
                    className="field"
                    value={branch}
                    onChange={(event) => setBranch(event.target.value)}
                  >
                    {BRANCHES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label" htmlFor="onboard-semester">
                      Semester
                    </label>
                    <input
                      id="onboard-semester"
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
                    <label className="field-label" htmlFor="onboard-target">
                      Target
                    </label>
                    <input
                      id="onboard-target"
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

                {!detailsValid ? (
                  <p role="alert" className="text-[0.82rem] font-semibold text-coral-deep">
                    Semester must be {MIN_SEMESTER}–{MAX_SEMESTER} and target {MIN_TARGET}–{MAX_TARGET}.
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                className="btn-primary mt-8 w-full"
                disabled={!detailsValid}
                onClick={() => setStep(2)}
              >
                Continue
                <ArrowRight size={16} strokeWidth={2.4} />
              </button>
            </section>
          ) : step === 2 ? (
            <section>
              <p className="mb-6 text-[0.92rem] leading-relaxed text-ink-muted">
                Classes only show up between these dates, and never in a break. Without them, the
                weeks after your semester ends still fill with classes.
              </p>

              <TermForm
                key={termFormKey}
                initial={
                  term ??
                  (() => {
                    const preset = currentOrNext(presets, today)
                    return preset ? presetDraft(preset) : undefined
                  })()
                }
                others={[]}
                presets={presets}
                today={today}
                submitLabel="Continue"
                onSubmit={(draft) => {
                  setTerm(draft)
                  setStep(3)
                }}
              />

              <div className="mt-3 space-y-4">
                <button
                  type="button"
                  className="btn-secondary w-full"
                  onClick={() => {
                    setTerm(null)
                    setStep(3)
                  }}
                >
                  Skip for now
                </button>
                <BackButton onClick={() => setStep(1)} />
              </div>
            </section>
          ) : (
            <section>
              <p className="text-[0.92rem] leading-relaxed text-ink-muted">
                Pick the days each one meets. This is what fills your daily check-in.
              </p>
              {term ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-mist px-3.5 py-1.5 text-[0.8rem] font-semibold">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-lime" />
                  {termName(term)} · {formatRange(term.start, term.end)}
                </p>
              ) : null}

              {drafts.length > 0 ? (
                <div className="mt-6 rounded-card bg-mist px-4">
                  {drafts.map((draft, index) => (
                    <div
                      key={`${draft.name}-${index}`}
                      className="flex items-center gap-3 border-b border-line-strong/40 py-3 last:border-b-0"
                    >
                      <span
                        aria-hidden
                        className="h-9 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: draft.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.98rem] font-bold tracking-[-0.015em]">{draft.name}</p>
                        <p className="mt-0.5 text-[0.8rem] text-ink-muted italic">
                          {draft.schedule.length > 0
                            ? `${draft.schedule.map((item) => WEEKDAY_LABELS[item.weekday]).join(' ')} · ${weeklyLoad(draft as Subject)}/wk`
                            : 'No days set'}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${draft.name}`}
                        onClick={() => setDrafts((list) => list.filter((_, position) => position !== index))}
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-paper active:opacity-60"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="mt-5 rounded-card border-[1.5px] border-line p-5">
                <SubjectForm
                  key={drafts.length}
                  submitLabel="Add to list"
                  defaultTarget={parsedTarget}
                  existingNames={drafts.map((draft) => draft.name)}
                  onSubmit={(draft) => setDrafts((list) => [...list, draft])}
                />
              </div>

              <div className="mt-7 space-y-4">
                <button
                  type="button"
                  className="btn-primary w-full"
                  disabled={busy}
                  onClick={() => void finish()}
                >
                  {busy ? (
                    'Setting up'
                  ) : drafts.length > 0 ? (
                    <>
                      <Check size={16} strokeWidth={2.6} />
                      Finish · {drafts.length}
                    </>
                  ) : (
                    'Skip for now'
                  )}
                </button>
                <BackButton
                  onClick={() => {
                    // Remount so the dates step shows what was chosen, not the
                    // suggestion it started from.
                    setTermFormKey((value) => value + 1)
                    setStep(2)
                  }}
                />
              </div>
            </section>
          )}
        </Paper>
      </div>
    </div>
  )
}

/** Each step's title: heavy and light words, as the hero sets them. */
const HEADINGS: { title: string; eyebrow: string; lines: HeroLine[] }[] = [
  {
    title: 'A little about your term',
    eyebrow: 'Welcome to Presently',
    lines: [{ text: 'A little' }, { text: 'about your', light: true }, { text: 'term' }]
  },
  {
    title: 'When does your semester run?',
    eyebrow: 'Semester dates',
    lines: [{ text: 'When does' }, { text: 'your semester', light: true }, { text: 'run?' }]
  },
  {
    title: 'Add your subjects',
    eyebrow: 'Last step',
    lines: [{ text: 'Add your', light: true }, { text: 'subjects' }]
  }
]

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="mx-auto flex items-center gap-1 text-[0.88rem] font-semibold text-ink-muted active:opacity-60"
      onClick={onClick}
    >
      <ChevronLeft size={16} strokeWidth={2.4} />
      Back
    </button>
  )
}
