import { describe, expect, it } from 'vitest'
import {
  ANNOUNCED_STARTS,
  PUBLISHED_SESSIONS,
  currentOrNext,
  instituteCalendar,
  presetDraft,
  projectSession,
  suggestPreset
} from './academicCalendar'
import { daysBetween, keyToDate, shiftKey } from './date'
import { hasTermErrors, validateTerm } from './term'
import type { Term } from '../types'

const [odd2026, even2027] = PUBLISHED_SESSIONS
const weekday = (key: string) => keyToDate(key).getDay()

const asTerm = (key: string, today: string): Term => {
  const preset = instituteCalendar(today).find((item) => item.key === key)!
  return { id: key, ...presetDraft(preset) }
}

describe('published calendars', () => {
  it('carries the dates from the IIITM PDFs', () => {
    // Odd semester: classes begin Mon 27 Jul, end of classes Fri 20 Nov 2026.
    expect(odd2026).toMatchObject({ start: '2026-07-27', end: '2026-11-20' })
    expect(weekday(odd2026.start)).toBe(1)
    expect(weekday(odd2026.end)).toBe(5)

    // Even semester: classes begin Thu 31 Dec 2026, last day Tue 20 Apr 2027.
    expect(even2027).toMatchObject({ start: '2026-12-31', end: '2027-04-20' })
    expect(weekday(even2027.start)).toBe(4)
    expect(weekday(even2027.end)).toBe(2)
  })

  it('makes every published session a valid term', () => {
    for (const session of PUBLISHED_SESSIONS) {
      expect(hasTermErrors(validateTerm({ label: 'x', ...session }, []))).toBe(false)
    }
  })
})

describe('projectSession', () => {
  it("lands July 2026's calendar on the start the institute has since announced", () => {
    // The one check available against reality: the Jan–Jul 2027 calendar
    // closes by announcing that the next semester begins Mon 26 Jul 2027.
    expect(projectSession(odd2026, 2027).start).toBe(ANNOUNCED_STARTS['odd-2027'])
  })

  it('keeps every date on its weekday and never drifts far from the calendar year', () => {
    for (const session of PUBLISHED_SESSIONS) {
      for (let years = 1; years <= 12; years += 1) {
        const projected = projectSession(session, session.year + years)
        const dates = [
          [session.start, projected.start],
          [session.end, projected.end],
          ...session.breaks.flatMap((item, index) => [
            [item.start, projected.breaks[index].start],
            [item.end, projected.breaks[index].end]
          ])
        ]

        for (const [from, to] of dates) {
          expect(weekday(to)).toBe(weekday(from))
          const sameDay = `${Number(from.slice(0, 4)) + years}${from.slice(4)}`
          expect(Math.abs(daysBetween(sameDay, to))).toBeLessThanOrEqual(3)
        }
      }
    }
  })
})

describe('instituteCalendar', () => {
  it('offers the semester that just ended, the next one, and an estimate after it', () => {
    const presets = instituteCalendar('2026-12-03')
    expect(presets.map((preset) => [preset.key, preset.label, preset.estimated])).toEqual([
      ['odd-2026', 'Jul–Dec 2026', false],
      ['even-2027', 'Jan–Jul 2027', false],
      ['odd-2027', 'Jul–Dec 2027', true]
    ])
  })

  it('starts the estimate from the announced first day', () => {
    const estimate = instituteCalendar('2026-12-03').find((preset) => preset.key === 'odd-2027')!
    expect(estimate.start).toBe('2027-07-26')
    expect(estimate.end).toBe(shiftKey(odd2026.end, 364))
    expect(estimate.breaks.map((item) => item.label)).toEqual([
      'Mid-semester exams',
      'Mid-semester break'
    ])
  })

  it('keeps projecting years after the last published calendar', () => {
    const presets = instituteCalendar('2031-03-01')
    expect(presets.length).toBeGreaterThan(0)
    expect(presets.every((preset) => preset.estimated)).toBe(true)
    expect(currentOrNext(presets, '2031-03-01')?.key).toBe('even-2031')
  })

  it('never offers two presets that overlap', () => {
    const presets = instituteCalendar('2029-01-01')
    presets.forEach((preset, index) => {
      if (index > 0) expect(preset.start > presets[index - 1].end).toBe(true)
    })
  })
})

describe('choosing what to fill in', () => {
  it('during a semester, the semester itself', () => {
    expect(currentOrNext(instituteCalendar('2026-10-01'), '2026-10-01')?.key).toBe('odd-2026')
  })

  it('between semesters, onboarding looks ahead to the next', () => {
    expect(currentOrNext(instituteCalendar('2026-12-03'), '2026-12-03')?.key).toBe('even-2027')
  })

  it('with nothing saved, Settings starts from the semester the subjects belong to', () => {
    const today = '2026-12-03'
    expect(suggestPreset(instituteCalendar(today), [], today)?.key).toBe('odd-2026')
  })

  it('with semesters saved, Settings offers the one after the latest', () => {
    const today = '2026-12-03'
    const presets = instituteCalendar(today)
    const odd = asTerm('odd-2026', today)
    const even = asTerm('even-2027', today)

    expect(suggestPreset(presets, [odd], today)?.key).toBe('even-2027')
    expect(suggestPreset(presets, [odd, even], today)?.key).toBe('odd-2027')
  })
})
