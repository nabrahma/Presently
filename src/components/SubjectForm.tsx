import { useId, useMemo, useState, type FormEvent } from 'react'
import { Check } from './Icons'
import { Choice } from './Choice'
import { RouteBullet } from './Route'
import { cn } from '../lib/cn'
import { inkOn } from '../lib/route'
import { weeklyLoad } from '../lib/schedule'
import {
  MAX_SESSIONS_PER_DAY,
  MAX_SUBJECT_CODE_LENGTH,
  MAX_SUBJECT_NAME_LENGTH,
  MAX_TARGET,
  MIN_TARGET,
  SUBJECT_COLORS,
  SUBJECT_TYPE_LABELS,
  WEEKDAY_LABELS,
  type ScheduleItem,
  type Subject,
  type SubjectType
} from '../types'

export type SubjectDraft = Omit<Subject, 'id' | 'createdAt'>

interface SubjectFormProps {
  initial?: Subject
  defaultTarget?: number
  existingNames?: string[]
  submitLabel: string
  onSubmit: (draft: SubjectDraft) => void | Promise<void>
  onCancel?: () => void
}

interface Errors {
  name?: string
  target?: string
}

export function SubjectForm({
  initial,
  defaultTarget = 75,
  existingNames = [],
  submitLabel,
  onSubmit,
  onCancel
}: SubjectFormProps) {
  const formId = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [code, setCode] = useState(initial?.code ?? '')
  const [type, setType] = useState<SubjectType>(initial?.subjectType ?? 'lecture')
  const [color, setColor] = useState(initial?.color ?? SUBJECT_COLORS[0])
  // Kept as a string so clearing the field does not momentarily mean zero.
  const [target, setTarget] = useState(String(initial?.targetPercentage ?? defaultTarget))
  const [schedule, setSchedule] = useState<ScheduleItem[]>(initial?.schedule ?? [])
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)

  const takenNames = useMemo(
    () => new Set(existingNames.map((value) => value.trim().toLowerCase())),
    [existingNames]
  )

  const toggleDay = (weekday: number) =>
    setSchedule((previous) =>
      previous.some((item) => item.weekday === weekday)
        ? previous.filter((item) => item.weekday !== weekday)
        : [...previous, { weekday, sessionsPerDay: 1 }].sort((a, b) => a.weekday - b.weekday)
    )

  const setSessions = (weekday: number, raw: number) =>
    setSchedule((previous) =>
      previous.map((item) =>
        item.weekday === weekday
          ? {
              ...item,
              sessionsPerDay: Number.isFinite(raw)
                ? Math.min(MAX_SESSIONS_PER_DAY, Math.max(1, Math.round(raw)))
                : 1
            }
          : item
      )
    )

  const validate = (): SubjectDraft | null => {
    const trimmedName = name.trim().slice(0, MAX_SUBJECT_NAME_LENGTH)
    const parsedTarget = Number(target)
    const next: Errors = {}

    if (!trimmedName) {
      next.name = 'Give the subject a name.'
    } else if (
      takenNames.has(trimmedName.toLowerCase()) &&
      trimmedName.toLowerCase() !== initial?.name.trim().toLowerCase()
    ) {
      next.name = 'You already have a subject with this name.'
    }

    if (!Number.isFinite(parsedTarget) || parsedTarget < MIN_TARGET || parsedTarget > MAX_TARGET) {
      next.target = `Pick a target between ${MIN_TARGET} and ${MAX_TARGET}.`
    }

    setErrors(next)
    if (Object.keys(next).length > 0) return null

    return {
      name: trimmedName,
      code: code.trim().slice(0, MAX_SUBJECT_CODE_LENGTH) || undefined,
      subjectType: type,
      color,
      targetPercentage: Math.round(parsedTarget),
      isArchived: initial?.isArchived ?? false,
      schedule: [...schedule].sort((a, b) => a.weekday - b.weekday)
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return

    const draft = validate()
    if (!draft) return

    setBusy(true)
    try {
      await onSubmit(draft)
    } finally {
      setBusy(false)
    }
  }

  const perWeek = weeklyLoad({ schedule } as Subject)

  const parsedTarget = Number(target)
  const preset = TARGETS.includes(parsedTarget)

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {/* The subject as it will appear everywhere else: its route bullet,
          its name, its week. It updates as the form is filled. */}
      <div className="flex items-center gap-3.5 rounded-2xl bg-night px-4 py-3.5 text-snow">
        <RouteBullet subject={{ name: name.trim() || 'New subject', code, color }} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[1.125rem] font-bold tracking-[-0.02em]">{name.trim() || 'New subject'}</p>
          <p className="mono-label mt-1.5 truncate text-snow-faint">
            {SUBJECT_TYPE_LABELS[type]} · {perWeek > 0 ? `${perWeek} a week` : 'No days yet'} ·{' '}
            {Number.isFinite(parsedTarget) ? `${parsedTarget}%` : '–'}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
        <div>
          <label className="field-label" htmlFor={`${formId}-name`}>
            Subject name
          </label>
          <input
            id={`${formId}-name`}
            className={cn('field', errors.name && 'border-coral')}
            value={name}
            maxLength={MAX_SUBJECT_NAME_LENGTH}
            autoComplete="off"
            placeholder="Data Structures"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${formId}-name-error` : undefined}
            onChange={(event) => {
              setName(event.target.value)
              if (errors.name) setErrors((previous) => ({ ...previous, name: undefined }))
            }}
          />
          {errors.name ? (
            <p id={`${formId}-name-error`} role="alert" className="mt-2 text-[0.8125rem] font-semibold text-coral-deep">
              {errors.name}
            </p>
          ) : null}
        </div>
        <div>
          <label className="field-label" htmlFor={`${formId}-code`}>
            Code <span className="font-normal text-ink-faint">· optional</span>
          </label>
          <input
            id={`${formId}-code`}
            className="field"
            value={code}
            maxLength={MAX_SUBJECT_CODE_LENGTH}
            autoComplete="off"
            placeholder="CS201"
            onChange={(event) => setCode(event.target.value)}
          />
        </div>
      </div>

      <fieldset>
        <legend className="field-label">Type</legend>
        <div role="radiogroup" aria-label="Type" className="flex flex-wrap gap-2">
          {(Object.keys(SUBJECT_TYPE_LABELS) as SubjectType[]).map((key) => (
            <Choice key={key} selected={type === key} onSelect={() => setType(key)}>
              {SUBJECT_TYPE_LABELS[key]}
            </Choice>
          ))}
        </div>
      </fieldset>

      <div>
        <label className="field-label" htmlFor={`${formId}-target`}>
          Target
        </label>
        <div className="flex flex-wrap gap-2">
          <div role="radiogroup" aria-label="Common targets" className="contents">
            {TARGETS.map((value) => (
              <Choice
                key={value}
                selected={parsedTarget === value}
                onSelect={() => {
                  setTarget(String(value))
                  if (errors.target) setErrors((previous) => ({ ...previous, target: undefined }))
                }}
              >
                {value}%
              </Choice>
            ))}
          </div>
          <span className="relative">
            <input
              id={`${formId}-target`}
              className={cn(
                'h-11 w-[6.5rem] rounded-full border-[1.5px] bg-white/60 pr-8 pl-4 text-[16px] text-ink focus:border-ink focus:outline-none',
                errors.target ? 'border-coral' : preset ? 'border-line' : 'border-ink'
              )}
              type="number"
              inputMode="numeric"
              min={MIN_TARGET}
              max={MAX_TARGET}
              placeholder="Other"
              value={preset ? '' : target}
              aria-invalid={Boolean(errors.target)}
              aria-describedby={errors.target ? `${formId}-target-error` : undefined}
              onChange={(event) => {
                setTarget(event.target.value)
                if (errors.target) setErrors((previous) => ({ ...previous, target: undefined }))
              }}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[0.8125rem] text-ink-faint">
              %
            </span>
          </span>
        </div>
        {errors.target ? (
          <p id={`${formId}-target-error`} role="alert" className="mt-2 text-[0.8125rem] font-semibold text-coral-deep">
            {errors.target}
          </p>
        ) : null}
      </div>

      <fieldset>
        <legend className="field-label">Colour</legend>
        <div className="flex flex-wrap gap-2.5">
          {SUBJECT_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`Colour ${option}`}
              aria-pressed={color === option}
              onClick={() => setColor(option)}
              className={cn(
                'grid size-9 place-items-center rounded-full transition-[scale] duration-150',
                color === option && 'scale-110 ring-2 ring-ink ring-offset-2 ring-offset-paper'
              )}
              style={{ backgroundColor: option }}
            >
              {color === option ? <Check size={15} strokeWidth={3} style={{ color: inkOn(option) }} /> : null}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="field-label">Meets on</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 0].map((weekday) => (
            <Choice
              key={weekday}
              mode="toggle"
              label={WEEKDAY_LABELS[weekday]}
              selected={schedule.some((item) => item.weekday === weekday)}
              onSelect={() => toggleDay(weekday)}
              className="px-0"
            >
              {WEEKDAY_LABELS[weekday].slice(0, 2)}
            </Choice>
          ))}
        </div>

        {schedule.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {schedule.map((item) => (
              <span key={item.weekday} className="flex h-10 items-center gap-1 rounded-full bg-mist py-1 pr-1 pl-3.5">
                <span className="text-[0.8125rem] font-semibold">{WEEKDAY_LABELS[item.weekday]}</span>
                <span className="mx-1 text-[0.8125rem] text-ink-faint">×</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_SESSIONS_PER_DAY}
                  value={item.sessionsPerDay}
                  aria-label={`Sessions on ${WEEKDAY_LABELS[item.weekday]}`}
                  onChange={(event) => setSessions(item.weekday, Number(event.target.value))}
                  className="h-8 w-11 rounded-full bg-paper text-center text-[16px] font-bold text-ink focus:outline-2 focus:outline-ink"
                />
              </span>
            ))}
          </div>
        ) : (
          /* A subject with no days never reaches the daily check-in, which is
             confusing enough to say out loud. */
          <p className="mt-3 text-[0.8125rem] leading-relaxed text-ink-muted">
            Without days, it won't appear in your daily check-in. You can still mark it from the calendar.
          </p>
        )}
      </fieldset>

      <div className="flex gap-3 pt-1">
        {onCancel ? (
          <button type="button" className="btn-secondary flex-1" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        ) : null}
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}

const TARGETS = [65, 70, 75, 80, 85]
