import {
  MAX_BREAKS_PER_TERM,
  MAX_TERMS,
  MAX_TERM_DAYS,
  MAX_TERM_LABEL_LENGTH,
  type AttendanceRecord,
  type Term,
  type TermBreak
} from '../types'
import { daysBetween, formatRange, isValidDateKey, monthSpan } from './date'

/*
  A timetable says which weekdays a subject meets. It cannot say which weeks.
  Without terms, the check-in kept producing classes through exam weeks, the
  mid-semester break and the whole vacation after the semester ended. Terms are
  the missing half: the weekly pattern applies only on a teaching day.

  Records are never filtered by term. A class that was marked stays visible and
  counted wherever it falls, because it happened.
*/

/** Where every "add your semester dates" prompt leads: Settings, form open. */
export const ADD_TERM_PATH = '/settings?semester=new'

/** What kind of day a date is, and the term that decides it. */
export type DayStatus =
  /** No dates given: every week counts, as before terms existed. */
  | { kind: 'unset' }
  | { kind: 'class'; term: Term }
  | { kind: 'break'; term: Term; pause: TermBreak }
  | { kind: 'before'; next: Term }
  | { kind: 'between'; previous: Term; next: Term }
  | { kind: 'after'; previous: Term }

export function sortTerms(terms: Term[]): Term[] {
  return [...terms].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))
}

/** Classifies a date against the terms. Date keys compare correctly as strings. */
export function dayStatus(terms: Term[], key: string): DayStatus {
  if (terms.length === 0) return { kind: 'unset' }

  let previous: Term | undefined
  for (const term of sortTerms(terms)) {
    if (key < term.start) {
      return previous ? { kind: 'between', previous, next: term } : { kind: 'before', next: term }
    }
    if (key <= term.end) {
      const pause = term.breaks.find((item) => key >= item.start && key <= item.end)
      return pause ? { kind: 'break', term, pause } : { kind: 'class', term }
    }
    previous = term
  }

  return { kind: 'after', previous: previous! }
}

/** True when the timetable applies: inside a term and outside its breaks. */
export function hasClasses(status: DayStatus): boolean {
  return status.kind === 'unset' || status.kind === 'class'
}

/**
 * Holiday and cancelled marks on days the semesters say had no classes: in a
 * break, between two semesters, or after the last one ended.
 *
 * Before semesters existed, the check-in offered classes on those days, and
 * marking them H or C was the only way to keep them from counting. They never
 * counted, so removing them changes no figure; they only clutter a subject's
 * history long after it is archived.
 *
 * Present and absent marks are never included. One on a day off may be a
 * makeup class, and it counts. Days before the first semester are left alone
 * too: nothing says whether an earlier, unrecorded semester had classes then.
 */
export function marksOnDaysOff(records: AttendanceRecord[], terms: Term[]): AttendanceRecord[] {
  if (terms.length === 0) return []
  const sorted = sortTerms(terms)

  return records.filter((record) => {
    if (record.status !== 'holiday' && record.status !== 'cancelled') return false
    const kind = dayStatus(sorted, record.recordDate).kind
    return kind === 'break' || kind === 'between' || kind === 'after'
  })
}

export type TermPhase = 'upcoming' | 'current' | 'ended'

export function termPhase(term: Pick<Term, 'start' | 'end'>, today: string): TermPhase {
  if (today < term.start) return 'upcoming'
  return today > term.end ? 'ended' : 'current'
}

/** The name to show: the one given, or the months it spans. */
export function termName(term: Pick<Term, 'label' | 'start' | 'end'>): string {
  return term.label.trim() || monthSpan(term.start, term.end)
}

/* -------------------------------------------------------------------------- */
/* Validation                                                                  */
/* -------------------------------------------------------------------------- */

export type TermDraft = Omit<Term, 'id'>

export interface TermErrors {
  dates?: string
  /** Indexed like the draft's breaks. */
  breaks?: (string | undefined)[]
  overlap?: string
}

export function hasTermErrors(errors: TermErrors): boolean {
  return Boolean(errors.dates || errors.overlap || errors.breaks?.some(Boolean))
}

/**
 * Checks a term before it is saved. `others` are the terms it must not
 * overlap: two terms on one day would make the day's status ambiguous.
 */
export function validateTerm(draft: TermDraft, others: Term[]): TermErrors {
  const errors: TermErrors = {}

  if (!isValidDateKey(draft.start) || !isValidDateKey(draft.end)) {
    errors.dates = 'Enter the first and last day of classes.'
    return errors
  }
  if (draft.end < draft.start) {
    errors.dates = 'The last day of classes is before the first.'
    return errors
  }
  if (daysBetween(draft.start, draft.end) > MAX_TERM_DAYS) {
    errors.dates = 'That is longer than a year. Check the dates.'
    return errors
  }

  const breakErrors = draft.breaks.map((item) => {
    if (!isValidDateKey(item.start) || !isValidDateKey(item.end)) return 'Enter both dates.'
    if (item.end < item.start) return 'It ends before it starts.'
    if (item.start < draft.start || item.end > draft.end) return 'It falls outside the semester.'
    return undefined
  })
  if (breakErrors.some(Boolean)) errors.breaks = breakErrors

  const clash = sortTerms(others).find((other) => draft.start <= other.end && draft.end >= other.start)
  if (clash) {
    errors.overlap = `Overlaps ${termName(clash)} (${formatRange(clash.start, clash.end)}).`
  }

  return errors
}

/* -------------------------------------------------------------------------- */
/* Untrusted input                                                             */
/* -------------------------------------------------------------------------- */

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const cleanLabel = (value: unknown, fallback: string) =>
  (typeof value === 'string' ? value.trim().slice(0, MAX_TERM_LABEL_LENGTH) : '') || fallback

const isRange = (start: unknown, end: unknown): boolean =>
  typeof start === 'string' &&
  typeof end === 'string' &&
  isValidDateKey(start) &&
  isValidDateKey(end) &&
  start <= end

/**
 * Terms arrive from a JSON column and from the device cache, so either could
 * hold anything: an older shape, a hand edit, a partial write. Whatever is not
 * a usable term is dropped rather than allowed to break the schedule.
 */
export function sanitizeTerms(value: unknown): Term[] {
  if (!Array.isArray(value)) return []

  const terms: Term[] = []
  for (const item of value) {
    if (!isObject(item) || typeof item.id !== 'string' || !isRange(item.start, item.end)) continue

    const start = item.start as string
    const end = item.end as string
    const breaks: TermBreak[] = (Array.isArray(item.breaks) ? item.breaks : [])
      .filter((entry): entry is Record<string, unknown> => isObject(entry) && isRange(entry.start, entry.end))
      .slice(0, MAX_BREAKS_PER_TERM)
      .map((entry) => ({
        label: cleanLabel(entry.label, 'Break'),
        start: entry.start as string,
        end: entry.end as string
      }))

    terms.push({
      id: item.id,
      label: cleanLabel(item.label, monthSpan(start, end)),
      start,
      end,
      breaks,
      ...(item.estimated === true ? { estimated: true } : {})
    })
  }

  // Past the cap, the oldest go: they are the least likely to still matter.
  return sortTerms(terms).slice(-MAX_TERMS)
}
