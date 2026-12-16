import { useId, useMemo, useState, type FormEvent } from 'react'
import { Plus, X } from './Icons'
import { INSTITUTE, presetDraft, type CalendarPreset } from '../lib/academicCalendar'
import { cn } from '../lib/cn'
import { daysBetween, formatRange, isValidDateKey, monthSpan } from '../lib/date'
import {
  hasTermErrors,
  validateTerm,
  type TermDraft,
  type TermErrors
} from '../lib/term'
import { MAX_BREAKS_PER_TERM, MAX_TERM_LABEL_LENGTH, type Term, type TermBreak } from '../types'

interface TermFormProps {
  /** The values to start from: a term being edited, or a suggestion. */
  initial?: TermDraft
  /** Terms the result must not overlap. */
  others: Term[]
  /** Published terms to fill the form from in one tap. */
  presets?: CalendarPreset[]
  today: string
  /**
   * How many active subjects could be archived on the way into a new
   * semester. Zero, or a term that has already started, hides the option.
   */
  archivable?: number
  archiveByDefault?: boolean
  submitLabel: string
  onSubmit: (draft: TermDraft, options: { archive: boolean }) => void | Promise<void>
  onCancel?: () => void
}

type BreakRow = TermBreak & { key: number }

const sameDates = (preset: CalendarPreset, draft: TermDraft) =>
  preset.start === draft.start &&
  preset.end === draft.end &&
  preset.breaks.length === draft.breaks.length &&
  preset.breaks.every(
    (item, index) => item.start === draft.breaks[index].start && item.end === draft.breaks[index].end
  )

export function TermForm({
  initial,
  others,
  presets = [],
  today,
  archivable = 0,
  archiveByDefault = false,
  submitLabel,
  onSubmit,
  onCancel
}: TermFormProps) {
  const formId = useId()

  // A preset this term already overlaps has been added; offering it again
  // would only produce an overlap error.
  const offered = useMemo(
    () =>
      presets.filter(
        (preset) => !others.some((term) => preset.start <= term.end && preset.end >= term.start)
      ),
    [others, presets]
  )

  const [label, setLabel] = useState(initial?.label ?? '')
  const [start, setStart] = useState(initial?.start ?? '')
  const [end, setEnd] = useState(initial?.end ?? '')
  const [breaks, setBreaks] = useState<BreakRow[]>(() =>
    (initial?.breaks ?? []).map((item, index) => ({ ...item, key: index }))
  )
  const [estimated, setEstimated] = useState(Boolean(initial?.estimated))
  const [presetKey, setPresetKey] = useState<string | null>(() =>
    initial ? (offered.find((preset) => sameDates(preset, initial))?.key ?? null) : null
  )
  const [archive, setArchive] = useState(archiveByDefault)
  const [errors, setErrors] = useState<TermErrors>({})
  const [busy, setBusy] = useState(false)
  const [nextKey, setNextKey] = useState(breaks.length)

  /** A date typed by hand is no longer the preset, or an estimate. */
  const edited = () => {
    setPresetKey(null)
    setEstimated(false)
    if (hasTermErrors(errors)) setErrors({})
  }

  const applyPreset = (preset: CalendarPreset) => {
    const draft = presetDraft(preset)
    setLabel(draft.label)
    setStart(draft.start)
    setEnd(draft.end)
    setBreaks(draft.breaks.map((item, index) => ({ ...item, key: nextKey + index })))
    setNextKey((value) => value + draft.breaks.length)
    setEstimated(preset.estimated)
    setPresetKey(preset.key)
    setErrors({})
  }

  const updateBreak = (key: number, changes: Partial<TermBreak>) => {
    setBreaks((list) => list.map((item) => (item.key === key ? { ...item, ...changes } : item)))
    if (changes.start !== undefined || changes.end !== undefined) edited()
  }

  const addBreak = () => {
    setBreaks((list) => [...list, { key: nextKey, label: '', start: '', end: '' }])
    setNextKey((value) => value + 1)
    edited()
  }

  const removeBreak = (key: number) => {
    setBreaks((list) => list.filter((item) => item.key !== key))
    edited()
  }

  const datesValid = isValidDateKey(start) && isValidDateKey(end)
  const showArchive = archivable > 0 && isValidDateKey(start) && start > today

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return

    const draft: TermDraft = {
      label: label.trim().slice(0, MAX_TERM_LABEL_LENGTH) || (datesValid ? monthSpan(start, end) : ''),
      start,
      end,
      breaks: breaks
        .map(({ label: name, start: from, end: to }) => ({
          label: name.trim().slice(0, MAX_TERM_LABEL_LENGTH) || 'Break',
          start: from,
          end: to
        })),
      ...(estimated ? { estimated: true } : {})
    }

    const found = validateTerm(draft, others)
    setErrors(found)
    if (hasTermErrors(found)) return

    draft.breaks.sort((a, b) => a.start.localeCompare(b.start))

    setBusy(true)
    try {
      await onSubmit(draft, { archive: showArchive && archive })
    } finally {
      setBusy(false)
    }
  }

  const selected = offered.find((preset) => preset.key === presetKey)

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {offered.length > 0 ? (
        <fieldset className="min-w-0">
          <legend className="field-label mb-3">{INSTITUTE} calendar</legend>
          <div className="space-y-2">
            {offered.map((preset) => {
              const chosen = presetKey === preset.key
              const span = daysBetween(preset.start, preset.end) + 1
              const at = (key: string) => (daysBetween(preset.start, key) / span) * 100
              return (
                <button
                  key={preset.key}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => applyPreset(preset)}
                  className={cn(
                    'relative isolate w-full overflow-hidden rounded-2xl px-4 pt-3.5 pb-4 text-left transition-colors active:scale-[0.99]',
                    chosen ? 'bg-night text-snow' : 'bg-mist text-ink md:hover:bg-line'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className={cn('block text-[1rem] font-bold tracking-[-0.02em]', chosen && 'pixel-label')}>
                        {preset.label}
                      </span>
                      <span className={cn('mono-label mt-1.5 block', chosen ? 'text-snow-faint' : 'text-ink-faint')}>
                        {formatRange(preset.start, preset.end)} · {Math.ceil(span / 7)} weeks
                      </span>
                    </span>
                    <span
                      className={cn(
                        'chip',
                        preset.estimated ? 'bg-violet-wash text-violet-deep' : 'bg-lime text-night'
                      )}
                    >
                      {preset.estimated ? 'Estimate' : 'Official'}
                    </span>
                  </span>
                  {/* The term as a bar, its breaks cut out in violet. */}
                  <span
                    aria-hidden
                    className={cn('relative mt-3.5 block h-1.5 rounded-full', chosen ? 'bg-lime' : 'bg-ink/15')}
                  >
                    {preset.breaks.map((pause) => (
                      <span
                        key={pause.start}
                        className="absolute inset-y-0 rounded-full bg-violet"
                        style={{
                          left: `${at(pause.start)}%`,
                          width: `${Math.max(1.5, at(pause.end) - at(pause.start))}%`
                        }}
                      />
                    ))}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-2.5 text-[0.8125rem] leading-relaxed text-ink-muted">
            {selected?.estimated
              ? "Not published yet, so these dates are last year's calendar moved forward a year. Check them when the institute publishes the real one."
              : 'Tap one to fill in its dates and breaks, or set your own below. Breaks show in violet.'}
          </p>
        </fieldset>
      ) : null}

      <div>
        <label className="field-label" htmlFor={`${formId}-label`}>
          Name
        </label>
        <input
          id={`${formId}-label`}
          className="field"
          value={label}
          maxLength={MAX_TERM_LABEL_LENGTH}
          autoComplete="off"
          placeholder={datesValid ? monthSpan(start, end) : 'Semester 6'}
          onChange={(event) => setLabel(event.target.value)}
        />
      </div>

      <div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(9.75rem,1fr))] gap-3">
          <div>
            <label className="field-label" htmlFor={`${formId}-start`}>
              First class
            </label>
            <input
              id={`${formId}-start`}
              className={cn('field px-3', errors.dates && 'border-coral')}
              type="date"
              value={start}
              aria-invalid={Boolean(errors.dates)}
              aria-describedby={errors.dates ? `${formId}-dates-error` : undefined}
              onChange={(event) => {
                setStart(event.target.value)
                edited()
              }}
            />
          </div>
          <div>
            <label className="field-label" htmlFor={`${formId}-end`}>
              Last class
            </label>
            <input
              id={`${formId}-end`}
              className={cn('field px-3', errors.dates && 'border-coral')}
              type="date"
              value={end}
              min={start || undefined}
              aria-invalid={Boolean(errors.dates)}
              aria-describedby={errors.dates ? `${formId}-dates-error` : undefined}
              onChange={(event) => {
                setEnd(event.target.value)
                edited()
              }}
            />
          </div>
        </div>
        {errors.dates ? (
          <p id={`${formId}-dates-error`} role="alert" className="mt-2 text-[0.8125rem] font-semibold text-coral-deep">
            {errors.dates}
          </p>
        ) : (
          <p className="mt-2.5 text-[0.8125rem] leading-relaxed text-ink-muted">
            The last day of classes, not of exams. Attendance stops counting there.
          </p>
        )}
      </div>

      <fieldset className="min-w-0">
        <legend className="field-label mb-3">Breaks</legend>

        {breaks.length > 0 ? (
          <div className="space-y-3">
            {breaks.map((item, index) => {
              const problem = errors.breaks?.[index]
              const name = item.label.trim() || `Break ${index + 1}`
              return (
                <div
                  key={item.key}
                  className={cn('rounded-2xl border-[1.5px] bg-mist p-3', problem ? 'border-coral' : 'border-transparent')}
                >
                  <div className="flex items-center gap-2">
                    <input
                      className="h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-transparent bg-paper px-3 text-[16px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-faint focus:border-ink focus:outline-none"
                      value={item.label}
                      maxLength={MAX_TERM_LABEL_LENGTH}
                      autoComplete="off"
                      placeholder="Mid-semester break"
                      aria-label={`Break ${index + 1} name`}
                      onChange={(event) => updateBreak(item.key, { label: event.target.value })}
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${name}`}
                      onClick={() => removeBreak(item.key)}
                      className="grid h-11 w-11 shrink-0 place-items-center text-ink-muted transition-colors hover:bg-paper active:opacity-60"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(9.75rem,1fr))] gap-2">
                    <input
                      type="date"
                      className="h-11 w-full rounded-xl border-[1.5px] border-transparent bg-paper px-2.5 text-[16px] text-ink focus:border-ink focus:outline-none"
                      value={item.start}
                      min={start || undefined}
                      max={end || undefined}
                      aria-label={`${name} from`}
                      onChange={(event) => updateBreak(item.key, { start: event.target.value })}
                    />
                    <input
                      type="date"
                      className="h-11 w-full rounded-xl border-[1.5px] border-transparent bg-paper px-2.5 text-[16px] text-ink focus:border-ink focus:outline-none"
                      value={item.end}
                      min={item.start || start || undefined}
                      max={end || undefined}
                      aria-label={`${name} to`}
                      onChange={(event) => updateBreak(item.key, { end: event.target.value })}
                    />
                  </div>
                  {problem ? (
                    <p role="alert" className="mt-2 text-[0.8125rem] font-semibold text-coral-deep">
                      {problem}
                    </p>
                  ) : null}
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-[0.8125rem] leading-relaxed text-ink-muted">
            Exam weeks and holidays with no regular classes. Days in a break stay off your check-in.
          </p>
        )}

        {breaks.length < MAX_BREAKS_PER_TERM ? (
          <button
            type="button"
            onClick={addBreak}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-4 text-[0.8125rem] font-semibold active:opacity-60"
          >
            <Plus size={13} />
            Add break
          </button>
        ) : null}
      </fieldset>

      {showArchive ? (
        <label className="flex cursor-pointer items-start gap-3 bg-lime-wash p-4">
          <input
            type="checkbox"
            checked={archive}
            onChange={(event) => setArchive(event.target.checked)}
            className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-ink"
          />
          <span className="min-w-0">
            <span className="block text-[1rem] font-bold tracking-[-0.01em]">
              Archive the {archivable} current {archivable === 1 ? 'subject' : 'subjects'}
            </span>
            <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ink-muted">
              A new semester brings new subjects. Archived ones keep their full history under
              Subjects, but stop appearing in your check-in.
            </span>
          </span>
        </label>
      ) : null}

      {errors.overlap ? (
        <p role="alert" className="text-[0.8125rem] font-semibold text-coral-deep">
          {errors.overlap}
        </p>
      ) : null}

      <div className="flex gap-3 pt-1">
        {onCancel ? (
          <button type="button" className="btn-secondary flex-1" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
        ) : null}
        <button type="submit" className="btn-primary flex-1" disabled={busy}>
          {busy ? 'Saving' : submitLabel}
        </button>
      </div>
    </form>
  )
}
