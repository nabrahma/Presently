import { describe, expect, it } from 'vitest'
import {
  dayStatus,
  hasClasses,
  hasTermErrors,
  marksOnDaysOff,
  sanitizeTerms,
  termPhase,
  validateTerm
} from './term'
import type { AttendanceRecord, Term } from '../types'

const term = (overrides: Partial<Term> = {}): Term => ({
  id: 't1',
  label: 'Jul–Dec 2026',
  start: '2026-07-27',
  end: '2026-11-20',
  breaks: [{ label: 'Mid-semester break', start: '2026-11-05', end: '2026-11-09' }],
  ...overrides
})

const next = term({
  id: 't2',
  label: 'Jan–Jul 2027',
  start: '2026-12-31',
  end: '2027-04-20',
  breaks: []
})

describe('dayStatus', () => {
  it('leaves every day open when no dates are set', () => {
    const status = dayStatus([], '2026-12-03')
    expect(status.kind).toBe('unset')
    expect(hasClasses(status)).toBe(true)
  })

  it('counts the first and last day of classes as teaching days', () => {
    expect(dayStatus([term()], '2026-07-27').kind).toBe('class')
    expect(dayStatus([term()], '2026-11-20').kind).toBe('class')
  })

  it('has no classes on any day of a break, ends included', () => {
    for (const day of ['2026-11-05', '2026-11-07', '2026-11-09']) {
      const status = dayStatus([term()], day)
      expect(status).toMatchObject({ kind: 'break', pause: { label: 'Mid-semester break' } })
      expect(hasClasses(status)).toBe(false)
    }
    expect(dayStatus([term()], '2026-11-10').kind).toBe('class')
  })

  it('knows the semester is over the day after the last class', () => {
    const status = dayStatus([term()], '2026-11-21')
    expect(status).toMatchObject({ kind: 'after', previous: { id: 't1' } })
    expect(hasClasses(status)).toBe(false)
  })

  it('names both sides of a gap between semesters', () => {
    expect(dayStatus([next, term()], '2026-12-03')).toMatchObject({
      kind: 'between',
      previous: { id: 't1' },
      next: { id: 't2' }
    })
  })

  it('has no classes before the first semester begins', () => {
    expect(dayStatus([next], '2026-12-30')).toMatchObject({ kind: 'before', next: { id: 't2' } })
    expect(dayStatus([next], '2026-12-31').kind).toBe('class')
  })
})

describe('termPhase', () => {
  it('reads upcoming, current and ended against today', () => {
    expect(termPhase(term(), '2026-07-26')).toBe('upcoming')
    expect(termPhase(term(), '2026-07-27')).toBe('current')
    expect(termPhase(term(), '2026-11-20')).toBe('current')
    expect(termPhase(term(), '2026-11-21')).toBe('ended')
  })
})

describe('validateTerm', () => {
  const draft = ({ id: _id, ...rest }: Term) => rest

  it('accepts a well-formed term', () => {
    expect(hasTermErrors(validateTerm(draft(term()), [next]))).toBe(false)
  })

  it('needs both dates', () => {
    expect(validateTerm(draft(term({ end: '' })), []).dates).toMatch(/first and last day/)
  })

  it('refuses a last class before the first', () => {
    expect(validateTerm(draft(term({ end: '2026-07-01' })), []).dates).toMatch(/before the first/)
  })

  it('refuses a range longer than a year', () => {
    expect(validateTerm(draft(term({ end: '2027-12-31' })), []).dates).toMatch(/longer than a year/)
  })

  it('points at the break that falls outside the semester', () => {
    const errors = validateTerm(
      draft(
        term({
          breaks: [
            { label: 'Fine', start: '2026-09-20', end: '2026-09-26' },
            { label: 'Too late', start: '2026-11-18', end: '2026-11-25' }
          ]
        })
      ),
      []
    )
    expect(errors.breaks).toEqual([undefined, expect.stringMatching(/outside the semester/)])
  })

  it('refuses a break that ends before it starts', () => {
    const errors = validateTerm(
      draft(term({ breaks: [{ label: 'Backwards', start: '2026-09-26', end: '2026-09-20' }] })),
      []
    )
    expect(errors.breaks?.[0]).toMatch(/ends before it starts/)
  })

  it('refuses to overlap another semester, and names it', () => {
    const errors = validateTerm(draft(term({ end: '2027-01-05' })), [next])
    expect(errors.overlap).toBe('Overlaps Jan–Jul 2027 (31 Dec 2026 – 20 Apr 2027).')
  })
})

describe('sanitizeTerms', () => {
  it('drops anything that is not a usable term', () => {
    expect(sanitizeTerms('nope')).toEqual([])
    expect(
      sanitizeTerms([
        null,
        { id: 'a' },
        { id: 'b', start: '2026-13-01', end: '2026-12-01' },
        { id: 'c', start: '2026-12-01', end: '2026-11-01' },
        { start: '2026-01-01', end: '2026-02-01' }
      ])
    ).toEqual([])
  })

  it('keeps good terms in date order and repairs what it can', () => {
    const result = sanitizeTerms([
      { id: 'late', label: 'Even', start: '2026-12-31', end: '2027-04-20', breaks: 'junk' },
      {
        id: 'early',
        label: '   ',
        start: '2026-07-27',
        end: '2026-11-20',
        estimated: 'yes',
        breaks: [
          { label: '', start: '2026-11-05', end: '2026-11-09' },
          { label: 'Bad', start: 'soon', end: '2026-11-09' }
        ]
      }
    ])

    expect(result).toEqual([
      {
        id: 'early',
        label: 'Jul–Nov 2026',
        start: '2026-07-27',
        end: '2026-11-20',
        breaks: [{ label: 'Break', start: '2026-11-05', end: '2026-11-09' }]
      },
      { id: 'late', label: 'Even', start: '2026-12-31', end: '2027-04-20', breaks: [] }
    ])
  })

  it('keeps the estimated flag only when it is really set', () => {
    const [kept] = sanitizeTerms([{ ...term(), estimated: true }])
    expect(kept.estimated).toBe(true)
  })
})

describe('marksOnDaysOff', () => {
  const mark = (recordDate: string, status: AttendanceRecord['status']): AttendanceRecord => ({
    id: `${recordDate}-${status}`,
    subjectId: 's1',
    recordDate,
    sessionIndex: 1,
    status,
    createdAt: '',
    updatedAt: ''
  })

  it('finds holidays and cancellations in a break, between semesters and after the last', () => {
    const found = marksOnDaysOff(
      [
        mark('2026-11-06', 'holiday'), // mid-semester break
        mark('2026-11-25', 'cancelled'), // after the last class, before the next term
        mark('2027-05-01', 'holiday') // after the last semester
      ],
      [term(), next]
    )
    expect(found.map((item) => item.recordDate)).toEqual(['2026-11-06', '2026-11-25', '2027-05-01'])
  })

  it('keeps holidays on days that had classes', () => {
    // A real holiday on a teaching day is a record of something that happened.
    expect(marksOnDaysOff([mark('2026-10-02', 'holiday')], [term()])).toEqual([])
  })

  it('never touches a mark that counts', () => {
    // A present or absent on a day off may be a makeup class.
    expect(
      marksOnDaysOff([mark('2026-11-06', 'present'), mark('2026-11-25', 'absent')], [term()])
    ).toEqual([])
  })

  it('leaves days before the first semester alone', () => {
    // An earlier semester may have had classes then; nothing says it did not.
    expect(marksOnDaysOff([mark('2026-06-01', 'holiday')], [term()])).toEqual([])
  })

  it('finds nothing without semester dates', () => {
    expect(marksOnDaysOff([mark('2026-11-06', 'holiday')], [])).toEqual([])
  })
})
