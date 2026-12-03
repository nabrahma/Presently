import type { Term, TermBreak } from '../types'
import { daysBetween, shiftKey } from './date'
import type { TermDraft } from './term'

/**
 * A ready-made term from a published academic calendar, offered so nobody has
 * to type dates that already exist in a PDF.
 */
export interface CalendarPreset {
  key: string
  label: string
  /** First day of classes. */
  start: string
  /** Last day of classes. */
  end: string
  breaks: TermBreak[]
  /** True when projected from an earlier year rather than published. */
  estimated: boolean
}

export interface Session {
  kind: 'odd' | 'even'
  /** The year in the session's name: July's for odd, January's for even. */
  year: number
  start: string
  end: string
  breaks: TermBreak[]
}

export const INSTITUTE = 'ABV-IIITM Gwalior'

/*
  ABV-IIITM Gwalior, from the Dean of Academic Affairs' calendars:

    Odd semester, July–December 2026
    https://iiitm.ac.in/public/uploads/media_uploads/1789447236_Final-Academic-Calender---July---Dec--2026-27-.pdf

    Even semester and summer term, January–July 2027
    https://iiitm.ac.in/public/uploads/media_uploads/1789447534_Ac-Calender-even-summer-Jan-July-2027.pdf

  A term runs from "Classes Begin" to "End of classes" / "Last Day of Classes".
  The theory mid-semester exam week and the mid-semester break are breaks:
  regular classes do not meet in either. The end-semester exams fall after the
  last day of classes, so they need no entry.

  The optional summer term is left out; it applies only to those who register.
  The institute notes its dates are indicative and may change.
*/
export const PUBLISHED_SESSIONS: Session[] = [
  {
    kind: 'odd',
    year: 2026,
    start: '2026-07-27',
    end: '2026-11-20',
    breaks: [
      { label: 'Mid-semester exams', start: '2026-09-20', end: '2026-09-26' },
      { label: 'Mid-semester break', start: '2026-11-05', end: '2026-11-09' }
    ]
  },
  {
    kind: 'even',
    year: 2027,
    start: '2026-12-31',
    end: '2027-04-20',
    breaks: [
      { label: 'Mid-semester exams', start: '2027-02-22', end: '2027-02-27' },
      { label: 'Mid-semester break', start: '2027-03-19', end: '2027-03-24' }
    ]
  }
]

/**
 * First days of classes that are published before the rest of their session.
 * The January–July 2027 calendar closes with the next semester's start.
 */
export const ANNOUNCED_STARTS: Record<string, string> = {
  'odd-2027': '2027-07-26'
}

const sessionKey = (kind: Session['kind'], year: number) => `${kind}-${year}`

const sessionLabel = (kind: Session['kind'], year: number) =>
  kind === 'odd' ? `Jul–Dec ${year}` : `Jan–Jul ${year}`

/**
 * Projects a session onto a later year.
 *
 * The shift is a whole number of weeks, so classes that began on a Monday
 * still begin on a Monday, and it is the week count closest to the years that
 * passed, so the drift from 365.24-day years never builds up. Moved forward
 * one year, July 2026's calendar lands on 26 July 2027: the date the institute
 * has since announced.
 */
export function projectSession(session: Session, year: number): Session {
  const days = Math.round(((year - session.year) * 365.2425) / 7) * 7
  return shiftSession(session, year, days)
}

function shiftSession(session: Session, year: number, days: number): Session {
  const move = (key: string) => shiftKey(key, days)
  return {
    kind: session.kind,
    year,
    start: move(session.start),
    end: move(session.end),
    breaks: session.breaks.map((item) => ({ ...item, start: move(item.start), end: move(item.end) }))
  }
}

const toPreset = (session: Session, estimated: boolean): CalendarPreset => ({
  key: sessionKey(session.kind, session.year),
  label: sessionLabel(session.kind, session.year),
  start: session.start,
  end: session.end,
  breaks: session.breaks,
  estimated
})

/**
 * The institute's terms around `today`: ones that ended in the last six
 * months, so a semester that just finished can still be recorded, through to
 * a year ahead. Beyond the published calendars, each kind of semester is
 * projected from its latest published year, starting from an announced first
 * day where there is one.
 */
export function instituteCalendar(today: string): CalendarPreset[] {
  const presets = PUBLISHED_SESSIONS.map((session) => toPreset(session, false))
  const horizon = shiftKey(today, 366)

  for (const kind of ['odd', 'even'] as const) {
    const latest = PUBLISHED_SESSIONS.filter((session) => session.kind === kind).sort(
      (a, b) => b.year - a.year
    )[0]
    if (!latest) continue

    for (let year = latest.year + 1; ; year += 1) {
      const announced = ANNOUNCED_STARTS[sessionKey(kind, year)]
      const session = announced
        ? shiftSession(latest, year, daysBetween(latest.start, announced))
        : projectSession(latest, year)
      if (session.start > horizon) break
      presets.push(toPreset(session, true))
    }
  }

  const since = shiftKey(today, -183)
  return presets
    .filter((preset) => preset.end >= since && preset.start <= horizon)
    .sort((a, b) => a.start.localeCompare(b.start))
}

/** The term in progress, or failing that the next to begin. */
export function currentOrNext(presets: CalendarPreset[], today: string): CalendarPreset | undefined {
  return presets.find((preset) => preset.end >= today)
}

/** Copies a preset into a draft the person can then change freely. */
export function presetDraft(preset: CalendarPreset): TermDraft {
  return {
    label: preset.label,
    start: preset.start,
    end: preset.end,
    breaks: preset.breaks.map((item) => ({ ...item })),
    ...(preset.estimated ? { estimated: true } : {})
  }
}

/**
 * What the add form starts filled with in Settings. With terms already saved,
 * the one after the latest; with none, the latest to have begun, because the
 * subjects someone already tracks belong to that one, even if it has ended.
 */
export function suggestPreset(
  presets: CalendarPreset[],
  terms: Term[],
  today: string
): CalendarPreset | undefined {
  const free = presets.filter(
    (preset) => !terms.some((term) => preset.start <= term.end && preset.end >= term.start)
  )

  if (terms.length > 0) {
    const latestEnd = terms.reduce((last, term) => (term.end > last ? term.end : last), terms[0].end)
    const next = free.find((preset) => preset.start > latestEnd)
    if (next) return next
  }

  const begun = free.filter((preset) => preset.start <= today)
  return begun.length > 0 ? begun[begun.length - 1] : free[0]
}
