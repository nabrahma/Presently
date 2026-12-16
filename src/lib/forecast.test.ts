import { describe, expect, it } from 'vitest'
import { attendanceStats } from './attendanceMath'
import {
  finalPercentage,
  forecast,
  forecastTerm,
  percentageIfMissed,
  remainingClasses,
  skipsAllowed,
  verdictFor
} from './forecast'
import type { AttendanceRecord, AttendanceStatus, Subject, Term } from '../types'

let counter = 0
const record = (status: AttendanceStatus, recordDate = '2026-01-01', sessionIndex = 1): AttendanceRecord => ({
  id: `r${(counter += 1)}`,
  subjectId: 's',
  recordDate,
  sessionIndex,
  status,
  createdAt: '',
  updatedAt: ''
})

const marks = (present: number, absent: number) => [
  ...Array.from({ length: present }, () => record('present')),
  ...Array.from({ length: absent }, () => record('absent'))
]

const subject = (schedule: Subject['schedule'], extra: Partial<Subject> = {}): Subject => ({
  id: 's',
  name: 'Compilers',
  subjectType: 'lecture',
  color: '#000',
  targetPercentage: 75,
  isArchived: false,
  createdAt: '',
  schedule,
  ...extra
})

// Monday 2 March to Friday 27 March 2027: four teaching weeks.
const term: Term = { id: 't', label: 'Spring', start: '2027-03-01', end: '2027-03-26', breaks: [] }

describe('skipsAllowed', () => {
  it('counts the remaining classes into the margin', () => {
    // 18 of 21 now, 27 to come: finishing at 75% of 48 needs 36 present,
    // and 18 + 27 = 45 possible, so 9 can go.
    expect(skipsAllowed(18, 21, 27, 75)).toBe(9)
  })

  it('is zero when every remaining class is needed, and null past that', () => {
    // 10 of 16 at 80% with 18 left: 80% of 34 is 27.2, and 28 is the most
    // possible, so not one of the 18 can go. With only 10 left, 80% is gone.
    expect(skipsAllowed(10, 16, 18, 80)).toBe(0)
    expect(skipsAllowed(10, 16, 10, 80)).toBeNull()
  })

  it('never offers more skips than there are classes left', () => {
    expect(skipsAllowed(40, 40, 2, 75)).toBe(2)
  })

  it('stays exact on the boundary where floating point would slip', () => {
    // 0.75 × 20 is 14.999999999999998 in floating point. 15 of 20 is exactly
    // on target, so one more absence still fits when one class is left.
    expect(skipsAllowed(15, 20, 0, 75)).toBe(0)
    expect(skipsAllowed(15, 19, 1, 75)).toBe(1)
  })

  it('cannot recover a missed class against a 100% target', () => {
    expect(skipsAllowed(9, 10, 30, 100)).toBeNull()
    expect(skipsAllowed(10, 10, 30, 100)).toBe(0)
  })
})

describe('remainingClasses', () => {
  const mwf = subject([
    { weekday: 1, sessionsPerDay: 1 },
    { weekday: 3, sessionsPerDay: 1 },
    { weekday: 5, sessionsPerDay: 1 }
  ])

  it('counts every timetabled session to the last day of classes', () => {
    expect(remainingClasses(mwf, term, '2027-03-01', [])).toBe(12)
    expect(remainingClasses(mwf, term, '2027-03-22', [])).toBe(3)
  })

  it('skips the breaks', () => {
    const withBreak = { ...term, breaks: [{ label: 'Mid-sem', start: '2027-03-08', end: '2027-03-14' }] }
    expect(remainingClasses(mwf, withBreak, '2027-03-01', [])).toBe(9)
  })

  it('counts from the first day when the semester has not started', () => {
    expect(remainingClasses(mwf, term, '2027-02-01', [])).toBe(12)
  })

  it("drops today's sessions as they are marked", () => {
    const twice = subject([{ weekday: 1, sessionsPerDay: 2 }])
    expect(remainingClasses(twice, term, '2027-03-22', [])).toBe(2)
    expect(remainingClasses(twice, term, '2027-03-22', [record('present', '2027-03-22', 1)])).toBe(1)
  })

  it('is zero for an archived subject or one with no timetable', () => {
    expect(remainingClasses({ ...mwf, isArchived: true }, term, '2027-03-01', [])).toBe(0)
    expect(remainingClasses(subject([]), term, '2027-03-01', [])).toBe(0)
  })
})

describe('forecastTerm', () => {
  const later: Term = { ...term, id: 'u', start: '2027-07-26', end: '2027-11-19' }

  it('uses the running semester, or the next one before any has started', () => {
    expect(forecastTerm([term], '2027-03-10')?.id).toBe('t')
    expect(forecastTerm([term], '2027-02-10')?.id).toBe('t')
  })

  it('has nothing to forecast between semesters or after the last', () => {
    expect(forecastTerm([term, later], '2027-05-01')).toBeNull()
    expect(forecastTerm([term], '2027-05-01')).toBeNull()
    expect(forecastTerm([], '2027-03-10')).toBeNull()
  })
})

describe('forecast', () => {
  it('splits the classes left into ones to attend and ones to spare', () => {
    const mwf = subject([
      { weekday: 1, sessionsPerDay: 1 },
      { weekday: 3, sessionsPerDay: 1 },
      { weekday: 5, sessionsPerDay: 1 }
    ])
    const records = marks(6, 2)
    const stats = attendanceStats(records, 75)
    const outlook = forecast(mwf, stats, [term], '2027-03-15', records)

    // Mon 15 to Fri 26 March: six classes. 6 of 8 so far, 14 in all: 75% is
    // 10.5, so 11 present, and 12 are possible: one can go.
    expect(outlook).toMatchObject({ remaining: 6, canSkip: 1, mustAttend: 5, best: 85.7 })
  })
})

describe('verdictFor', () => {
  const outlook = (canSkip: number | null) => ({
    term,
    remaining: 10,
    canSkip,
    mustAttend: canSkip === null ? 10 : 10 - canSkip,
    best: 90,
    target: 75
  })
  const stats = attendanceStats(marks(8, 2), 75)

  it('reads the forecast when there is one', () => {
    expect(verdictFor(stats, outlook(3))).toBe('safe')
    expect(verdictFor(stats, outlook(1))).toBe('last')
    expect(verdictFor(stats, outlook(0))).toBe('no')
    expect(verdictFor(stats, outlook(null))).toBe('lost')
  })

  it('falls back to the margin from what has happened', () => {
    expect(verdictFor(attendanceStats(marks(15, 2), 75), null)).toBe('safe')
    expect(verdictFor(attendanceStats(marks(12, 5), 75), null)).toBe('no')
    expect(verdictFor(attendanceStats([], 75), null)).toBe('unknown')
  })
})

describe('what-if figures', () => {
  const stats = attendanceStats(marks(10, 6), 80)

  it('projects the final percentage for a number of skips', () => {
    expect(finalPercentage(stats, 18, 0)).toBe(82.4)
    expect(finalPercentage(stats, 18, 18)).toBe(29.4)
  })

  it('shows what one more absence does today', () => {
    expect(percentageIfMissed(stats)).toBe(58.8)
  })
})
