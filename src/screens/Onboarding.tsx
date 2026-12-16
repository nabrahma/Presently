import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Check, ChevronLeft, Trash2 } from '../components/Icons'
import { Booting } from '../components/Booting'
import { Hero, type HeroLine } from '../components/Hero'
import { Paper } from '../components/Panel'
import { Wordmark } from '../components/Shell'
import { CalendarRunner } from '../components/Artwork'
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

  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0
  }, [step])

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
    <div ref={scroll} className="scroll-region h-full">
      <div
        className="mx-auto flex min-h-full w-full max-w-[34rem] flex-col px-3 lg:grid lg:max-w-[75rem] lg:grid-cols-[1fr_1.2fr] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-12 lg:px-8"
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, var(--safe-bottom))'
        }}
      >
        <div className="mb-3 px-2 lg:col-span-2 lg:mb-9 lg:px-0">
          <div className="mb-4 flex items-center justify-between">
            <Wordmark />
            <span className="text-[0.85rem] text-snow-muted">
              Step {step}/{STEPS}
            </span>
          </div>
          {/* One segment per step, filled as each is passed. */}
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: STEPS }, (_, index) => (
              <div key={index} className="h-1 overflow-hidden bg-night-line">
                <motion.div
                  className="h-full bg-lime"
                  initial={false}
                  animate={{ width: index < step ? '100%' : '0%' }}
                  transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1 px-2 lg:sticky lg:top-6 lg:flex-col-reverse lg:items-stretch lg:px-0">
          <div className="min-w-0 flex-1">
            <Hero title={heading.title} lines={heading.lines} eyebrow={heading.eyebrow} />
          </div>
          <CalendarRunner className="w-[40%] shrink-0 lg:mb-4 lg:w-[82%]" />
        </div>

        <Paper>
          {step === 1 ? (
            <section>
              <p className="text-[0.92rem] leading-relaxed text-ink-muted">
                Choose your branch, semester and default attendance target. You can change these later.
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
                <ArrowRight size={16} />
              </button>
            </section>
          ) : step === 2 ? (
            <section>
              <p className="mb-6 text-[0.92rem] leading-relaxed text-ink-muted">
                Set your semester dates to pause check-ins during breaks and after the last day of classes.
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
                <p className="mt-3 inline-flex items-center gap-2 bg-mist px-3.5 py-1.5 text-[0.8rem] font-semibold">
                  <span aria-hidden className="h-2 w-2 bg-lime" />
                  {termName(term)} · {formatRange(term.start, term.end)}
                </p>
              ) : null}

              {drafts.length > 0 ? (
                <div className="mt-6 pixel-card bg-mist px-4">
                  {drafts.map((draft, index) => (
                    <div
                      key={`${draft.name}-${index}`}
                      className="flex items-center gap-3 border-b border-line-strong/40 py-3 last:border-b-0"
                    >
                      <span
                        aria-hidden
                        className="h-9 w-1.5 shrink-0"
                        style={{ backgroundColor: draft.color }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.98rem] font-bold tracking-[-0.015em]">{draft.name}</p>
                        <p className="mt-0.5 text-[0.8rem] text-ink-muted">
                          {draft.schedule.length > 0
                            ? `${draft.schedule.map((item) => WEEKDAY_LABELS[item.weekday]).join(' ')} · ${weeklyLoad(draft as Subject)}/wk`
                            : 'No days set'}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${draft.name}`}
                        onClick={() => setDrafts((list) => list.filter((_, position) => position !== index))}
                        className="grid h-10 w-10 shrink-0 place-items-center text-ink-muted transition-colors hover:bg-paper active:opacity-60"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="mt-5 border-t border-line pt-5">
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
                      <Check size={16} />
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
      <ChevronLeft size={16} />
      Back
    </button>
  )
}
