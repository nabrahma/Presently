import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Check, ChevronLeft, Minus, Plus, Trash2 } from '../components/Icons'
import { Booting } from '../components/Booting'
import { Hero, type HeroLine } from '../components/Hero'
import { Paper } from '../components/Panel'
import { Choice } from '../components/Choice'
import { useMediaQuery } from '../lib/useMediaQuery'
import { cn } from '../lib/cn'
import { DotMatrix, LedPoster } from '../components/Pixel'
import { daysBetween } from '../lib/date'
import { RouteLine } from '../components/Route'
import { skipsAllowed } from '../lib/forecast'
import { Wordmark } from '../components/Shell'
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
  const compact = !useMediaQuery('(min-width: 1024px)')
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
        className="mx-auto flex min-h-full w-full max-w-[34rem] flex-col px-3 lg:h-full lg:max-w-[96rem] lg:px-8"
        style={{
          paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
          paddingBottom: 'max(1rem, var(--safe-bottom))'
        }}
      >
        <div className="mb-4 shrink-0 px-2 lg:mb-6 lg:px-0">
          <div className="mb-4 flex items-center justify-between">
            <Wordmark />
            <span className="mono-label text-snow-muted">
              Step {step} of {STEPS}
            </span>
          </div>
          {/* One segment per step, filled as each is passed. */}
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: STEPS }, (_, index) => (
              <div key={index} className="h-1.5 overflow-hidden rounded-full bg-night-line">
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

        <div className="flex flex-1 flex-col gap-4 lg:grid lg:min-h-0 lg:grid-cols-12 lg:gap-5">
          {/* The poster: what this step is for, and where it sits in setup. */}
          <div className="flex flex-col px-2 lg:col-span-6 lg:min-h-0 lg:px-0">
            <Hero title={heading.title} lines={heading.lines} eyebrow={heading.eyebrow} />
            <div className="mt-2 hidden min-h-0 flex-1 flex-col gap-3 lg:flex">
              <LedPoster
                className="min-h-0 flex-1"
                tag={`Sem ${semester || 1} · ${branch}`}
                lines={posterLines[step - 1]}
                frames={[
                  step === 1
                    ? { value: detailsValid ? `${parsedTarget}%` : '--', caption: 'Your target' }
                    : step === 2
                      ? {
                          value: term ? String(Math.ceil((daysBetween(term.start, term.end) + 1) / 7)) : '--',
                          caption: 'Weeks of classes'
                        }
                      : { value: String(drafts.length).padStart(2, '0'), caption: 'Subjects added' }
                ]}
              />
              <ol className="grid grid-cols-3 gap-3">
                {HEADINGS.map((item, index) => {
                  const current = index + 1 === step
                  const done = index + 1 < step
                  return (
                    <li
                      key={item.title}
                      aria-current={current ? 'step' : undefined}
                      className={cn(
                        'tile relative overflow-hidden px-4 pt-3.5 pb-4',
                        current ? 'text-night' : 'bg-night-high text-snow-muted'
                      )}
                    >
                      {current ? <span aria-hidden className="led-fill absolute inset-0 bg-lime" /> : null}
                      <span className={cn('relative mono-label block', current ? 'text-night/70' : 'text-snow-faint')}>
                        {done ? 'Done' : `Step ${index + 1}`}
                      </span>
                      <span className={cn('relative mt-2 block text-[1rem] leading-tight font-bold', current && 'pixel-label')}>
                        {STEP_NAMES[index]}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>

          <div className="flex min-w-0 flex-col lg:col-span-6 lg:min-h-0">
        <Paper className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          {step === 1 ? (
            <section className="lg:flex lg:min-h-full lg:flex-col">
              <div className="flex items-baseline justify-between gap-3">
                <p className="mono-label text-ink-faint">About you</p>
                <p className="text-[0.8125rem] text-ink-muted">You can change this anytime.</p>
              </div>

              <div className="mt-4 space-y-5 lg:mt-5 lg:space-y-6">
                <fieldset>
                  <legend className="field-label">Branch</legend>
                  <div role="radiogroup" aria-label="Branch" className="flex flex-wrap gap-2">
                    {BRANCHES.map((item) => (
                      <Choice key={item} size={compact ? 'sm' : 'md'} selected={branch === item} onSelect={() => setBranch(item)}>
                        {item === 'Mathematics & Scientific Computing' ? 'Maths & SC' : item}
                      </Choice>
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:gap-6">
                  <div>
                    <p id="onboard-semester-label" className="field-label">
                      Semester
                    </p>
                    {/* A stepper around a lit figure: a semester is picked, not typed. */}
                    <div className="flex items-center gap-2" role="group" aria-labelledby="onboard-semester-label">
                      <button
                        type="button"
                        aria-label="Previous semester"
                        disabled={parsedSemester <= MIN_SEMESTER}
                        onClick={() => setSemester(String(Math.max(MIN_SEMESTER, parsedSemester - 1)))}
                        className="keycap grid size-10 place-items-center text-ink hover:bg-mist disabled:opacity-30 lg:size-12"
                      >
                        <Minus size={18} />
                      </button>
                      <output
                        aria-live="polite"
                        aria-label={`Semester ${parsedSemester}`}
                        className="grid h-12 w-[4.5rem] place-items-center rounded-2xl bg-night px-3 text-lime lg:h-16 lg:w-[5.5rem]"
                      >
                        <DotMatrix value={String(parsedSemester || 1).padStart(2, '0')} className="h-7 lg:h-9" />
                      </output>
                      <button
                        type="button"
                        aria-label="Next semester"
                        disabled={parsedSemester >= MAX_SEMESTER}
                        onClick={() => setSemester(String(Math.min(MAX_SEMESTER, (parsedSemester || 0) + 1)))}
                        className="keycap grid size-10 place-items-center text-ink hover:bg-mist disabled:opacity-30 lg:size-12"
                      >
                        <Plus size={18} />
                      </button>
                    </div>
                  </div>

                  <fieldset className="min-w-0">
                    <legend className="field-label">Target</legend>
                    <div role="radiogroup" aria-label="Target" className="flex flex-wrap gap-2">
                      {TARGETS.map((value) => (
                        <Choice
                          key={value}
                          size={compact ? 'sm' : 'md'}
                          selected={parsedTarget === value}
                          onSelect={() => setTarget(String(value))}
                        >
                          {value}%
                        </Choice>
                      ))}
                      <label className="relative">
                        <span className="sr-only">Another target, in percent</span>
                        <input
                          id="onboard-target"
                          className={cn(
                            'h-11 w-24 rounded-full border-[1.5px] bg-white/60 pr-8 pl-4 text-[16px] text-ink focus:border-ink focus:outline-none',
                            TARGETS.includes(parsedTarget) ? 'border-line' : 'border-ink'
                          )}
                          type="number"
                          inputMode="numeric"
                          min={MIN_TARGET}
                          max={MAX_TARGET}
                          placeholder="Other"
                          value={TARGETS.includes(parsedTarget) ? '' : target}
                          onChange={(event) => setTarget(event.target.value)}
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[0.875rem] text-ink-faint">
                          %
                        </span>
                      </label>
                    </div>
                  </fieldset>
                </div>

                {!detailsValid ? (
                  <p role="alert" className="text-[0.8125rem] font-semibold text-coral-deep">
                    Semester must be {MIN_SEMESTER}–{MAX_SEMESTER} and target {MIN_TARGET}–{MAX_TARGET}.
                  </p>
                ) : null}
              </div>

              {/* On a phone the preview is one line, so setup never scrolls. */}
              <p className="mt-4 text-[0.875rem] leading-snug text-ink-muted lg:hidden">
                {detailsValid ? (
                  <>
                    At {parsedTarget}%, a subject that meets three times a week lets you miss{' '}
                    <span className="font-bold text-lime-deep">
                      {skipsAllowed(0, 0, 48, parsedTarget) ?? 0} of 48
                    </span>{' '}
                    classes in sixteen weeks.
                  </>
                ) : (
                  'Pick a goal to see how much room it leaves.'
                )}
              </p>
              <TargetPreview target={detailsValid ? parsedTarget : null} />

              <button
                type="button"
                className="btn-primary mt-5 w-full lg:mt-auto"
                disabled={!detailsValid}
                onClick={() => setStep(2)}
              >
                Continue
                <ArrowRight size={16} />
              </button>
            </section>
          ) : step === 2 ? (
            <section>
              <p className="mb-6 text-[1rem] leading-relaxed text-ink-muted">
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
              <p className="text-[1rem] leading-relaxed text-ink-muted">
                Pick the days each one meets. This is what fills your daily check-in.
              </p>
              {term ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-mist px-3.5 py-1.5 text-[0.8125rem] font-semibold">
                  <span aria-hidden className="size-2 rounded-full bg-lime" />
                  {termName(term)} · {formatRange(term.start, term.end)}
                </p>
              ) : null}

              {drafts.length > 0 ? (
                <div className="mt-6 tile bg-mist px-4">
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
                        <p className="truncate text-[1rem] font-bold tracking-[-0.015em]">{draft.name}</p>
                        <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
                          {draft.schedule.length > 0
                            ? `${draft.schedule.map((item) => WEEKDAY_LABELS[item.weekday]).join(' ')} · ${weeklyLoad(draft as Subject)}/wk`
                            : 'No days set'}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${draft.name}`}
                        onClick={() => setDrafts((list) => list.filter((_, position) => position !== index))}
                        className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-paper active:scale-[0.96]"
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
      </div>
    </div>
  )
}

const TARGETS = [60, 65, 70, 75, 80, 85, 90]
const STEP_NAMES = ['About you', 'Semester dates', 'Subjects']

const posterLines: [string, string][] = [
  ['Set your target', 'Classes you can miss'],
  ['Semester dates', 'Classes left'],
  ['Add subjects', 'Can I skip today']
]

/** Each step's title: heavy and light words, as the hero sets them. */
const HEADINGS: { title: string; eyebrow: string; lines: HeroLine[] }[] = [
  {
    title: 'About your term',
    eyebrow: 'Welcome to Presently',
    lines: [{ text: 'About' }, { text: 'your term', light: true }]
  },
  {
    title: 'When does your semester run?',
    eyebrow: 'Semester dates',
    lines: [{ text: 'When does your' }, { text: 'semester run?', light: true }]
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
      className="mx-auto flex items-center gap-1 text-[0.875rem] font-semibold text-ink-muted active:opacity-60"
      onClick={onClick}
    >
      <ChevronLeft size={16} />
      Back
    </button>
  )
}

/**
 * What a target means, while it is being chosen: for a subject that meets
 * three times a week for sixteen weeks, how many of its classes could go.
 * It is the whole idea of the app, met before the app is.
 */
function TargetPreview({ target }: { target: number | null }) {
  const total = 48
  const skips = target === null ? null : (skipsAllowed(0, 0, total, target) ?? 0)
  const outlook =
    skips === null
      ? null
      : { term: PREVIEW_TERM, remaining: total, canSkip: skips, mustAttend: total - skips, best: 100, target: target ?? 75 }

  return (
    <div className="mt-6 mb-6 hidden rounded-[1.4rem] bg-night px-7 pt-6 pb-6 text-snow lg:block">
      <p className="mono-label text-snow-faint">What your target means</p>
      <div className="mt-4 flex items-center gap-5">
        <DotMatrix value={skips === null ? '--' : String(skips)} className="h-16 shrink-0 text-lime lg:h-28" />
        <p className="text-[1rem] leading-snug text-snow-muted lg:text-[1.125rem]">
          {skips === null ? (
            'Pick a target to see how much room it leaves.'
          ) : (
            <>
              At <span className="font-semibold text-snow">{target}%</span>, a subject that meets three times a week
              for sixteen weeks lets you miss <span className="font-semibold text-lime">{skips}</span> of its {total}{' '}
              classes.
            </>
          )}
        </p>
      </div>
      <RouteLine records={[]} outlook={outlook} color="var(--color-lime)" className="mt-5 mr-2 ml-1" />
    </div>
  )
}

const PREVIEW_TERM = { id: 'preview', label: 'Preview', start: '2026-01-01', end: '2026-04-30', breaks: [] }
