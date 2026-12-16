import { normalizeTarget, type AttendanceStats } from './attendanceMath'
import { keyToDate, shiftKey } from './date'
import { dayStatus } from './term'
import type { AttendanceRecord, Subject, Term } from '../types'

/*
  The question students actually ask is not "what is my percentage" but "how
  many more can I miss, with the classes that are left". Answering it needs the
  future: the timetable says which weekdays a subject meets, and the semester
  says until when, minus its breaks.

  Everything here is a forecast from the timetable. Cancellations nobody has
  announced yet cannot be known, and they only ever make the real figure more
  generous, never less.
*/

export interface Forecast {
  term: Term
  /** Classes still to come this semester. Today's unmarked ones count. */
  remaining: number
  /**
   * How many of the remaining classes can be missed while still finishing at
   * the target. Null when the target is out of reach even attending them all.
   */
  canSkip: number | null
  /** Remaining classes that have to be attended: `remaining - canSkip`. */
  mustAttend: number
  /** The final percentage if every remaining class is attended. */
  best: number | null
  /** The subject's target, normalised: the line every figure here is held to. */
  target: number
}

/**
 * The semester a forecast is for: the one running today, or the next one when
 * none has started yet. After the last semester ends there is nothing left to
 * forecast, and between two semesters the subjects on screen belong to the one
 * that just ended.
 */
export function forecastTerm(terms: Term[], today: string): Term | null {
  const status = dayStatus(terms, today)
  if (status.kind === 'class' || status.kind === 'break') return status.term
  if (status.kind === 'before') return status.next
  return null
}

/** Safety valve for a malformed term: no semester runs longer than a year. */
const MAX_DAYS = 400

/**
 * Sessions a subject still meets in a term, from today to the last day of
 * classes. Today counts only for the sessions not already marked, so marking a
 * class moves it from "left" to "done" instead of counting it twice.
 */
export function remainingClasses(
  subject: Subject,
  term: Term,
  today: string,
  records: AttendanceRecord[]
): number {
  if (subject.isArchived || subject.schedule.length === 0) return 0

  const perWeekday = new Map(subject.schedule.map((item) => [item.weekday, item.sessionsPerDay]))
  const markedToday = new Set(
    records
      .filter((record) => record.subjectId === subject.id && record.recordDate === today)
      .map((record) => record.sessionIndex)
  )

  let count = 0
  let key = today > term.start ? today : term.start

  for (let step = 0; key <= term.end && step < MAX_DAYS; step += 1, key = shiftKey(key, 1)) {
    if (term.breaks.some((pause) => key >= pause.start && key <= pause.end)) continue

    const sessions = perWeekday.get(keyToDate(key).getDay()) ?? 0
    if (sessions === 0) continue

    if (key === today) {
      for (let index = 1; index <= sessions; index += 1) {
        if (!markedToday.has(index)) count += 1
      }
    } else {
      count += sessions
    }
  }

  return count
}

const round1 = (value: number) => Math.round(value * 10) / 10

/**
 * The most classes that can be missed out of `remaining` while still finishing
 * at the target, worked in integer space like the rest of the maths:
 *
 *   (present + remaining - skips) / (total + remaining) >= target / 100
 *   skips <= (100 (present + remaining) - target (total + remaining)) / 100
 *
 * Null when even attending every remaining class falls short.
 */
export function skipsAllowed(present: number, total: number, remaining: number, targetPercentage: number) {
  const target = normalizeTarget(targetPercentage)
  const slack = 100 * (present + remaining) - target * (total + remaining)
  if (slack < 0) return null
  return Math.min(remaining, Math.floor(slack / 100))
}

/** The final percentage if `skips` of the remaining classes are missed. */
export function finalPercentage(stats: AttendanceStats, remaining: number, skips: number): number | null {
  const total = stats.total + remaining
  if (total === 0) return null
  const missed = Math.max(0, Math.min(remaining, skips))
  return round1(((stats.present + remaining - missed) / total) * 100)
}

export function forecast(
  subject: Subject,
  stats: AttendanceStats,
  terms: Term[],
  today: string,
  records: AttendanceRecord[]
): Forecast | null {
  const term = forecastTerm(terms, today)
  if (!term || subject.isArchived) return null

  const remaining = remainingClasses(subject, term, today, records)
  const canSkip = skipsAllowed(stats.present, stats.total, remaining, subject.targetPercentage)

  return {
    term,
    remaining,
    canSkip,
    mustAttend: canSkip === null ? remaining : remaining - canSkip,
    best: finalPercentage(stats, remaining, 0),
    target: normalizeTarget(subject.targetPercentage)
  }
}

/**
 * The answer to "can I skip this one", for one subject.
 *
 *   safe     there is room to miss it, with more to spare after
 *   last     there is room for exactly one more absence: this would be it
 *   no       missing it would cost the target
 *   lost     the target is out of reach; every class still raises the final figure
 *   unknown  nothing marked and no semester to forecast from
 */
export type Verdict = 'safe' | 'last' | 'no' | 'lost' | 'unknown'

export function verdictFor(stats: AttendanceStats, outlook: Forecast | null): Verdict {
  if (outlook) {
    if (outlook.canSkip === null) return 'lost'
    if (outlook.canSkip >= 2) return 'safe'
    return outlook.canSkip === 1 ? 'last' : 'no'
  }

  // Without a semester, the margin is what can be missed from today with no
  // classes after it: the conservative reading, and always true.
  if (stats.total === 0) return 'unknown'
  if (stats.bunkable === null) return stats.comeback === null ? 'lost' : 'no'
  if (stats.bunkable >= 2) return 'safe'
  return stats.bunkable === 1 ? 'last' : 'no'
}

/** How many can be missed, whichever reading applies. Null when none can. */
export function skipRoom(stats: AttendanceStats, outlook: Forecast | null): number | null {
  if (outlook) return outlook.canSkip
  return stats.bunkable
}

/** The percentage straight after missing the next class, if nothing else changes. */
export function percentageIfMissed(stats: AttendanceStats): number | null {
  if (stats.total === 0) return 0
  return round1((stats.present / (stats.total + 1)) * 100)
}

/** The percentage straight after attending the next class. */
export function percentageIfAttended(stats: AttendanceStats): number {
  return round1(((stats.present + 1) / (stats.total + 1)) * 100)
}
