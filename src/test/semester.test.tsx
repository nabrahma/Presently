/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { StoreProvider } from '../lib/store'
import { shiftKey, todayKey } from '../lib/date'
import type { AttendanceRecord, Term } from '../types'

/*
  Semester dates, end to end: the reason they exist is that a finished
  semester kept filling the daily check-in with classes. Every date here is
  relative to the day the suite runs, so the checks hold on any day.
*/

vi.mock('../lib/supabaseClient', () => ({
  supabase: null,
  isCloudEnabled: false,
  describeError: (error: unknown) => String(error)
}))

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, () => undefined],
    offlineReady: [false, () => undefined],
    updateServiceWorker: async () => undefined
  })
}))

const DATA_KEY = 'presently:v3:data:guest'
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, sessionsPerDay: 1 }))

function mount(route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <StoreProvider>
        <App />
      </StoreProvider>
    </MemoryRouter>
  )
}

const term = (overrides: Partial<Term> = {}): Term => ({
  id: 'term-1',
  label: 'Odd semester',
  start: shiftKey(todayKey(), -30),
  end: shiftKey(todayKey(), 30),
  breaks: [],
  ...overrides
})

const record = (recordDate: string, status: AttendanceRecord['status'] = 'present'): AttendanceRecord => ({
  id: `r-${recordDate}`,
  subjectId: 'algo',
  recordDate,
  sessionIndex: 1,
  status,
  createdAt: '',
  updatedAt: ''
})

/** One subject that meets every day, so only the dates decide. */
function seed(terms: Term[], records: AttendanceRecord[] = []) {
  window.localStorage.setItem(
    DATA_KEY,
    JSON.stringify({
      profile: {
        id: 'guest',
        branch: 'CSE',
        semester: 5,
        defaultTargetPercentage: 75,
        onboarded: true,
        terms
      },
      subjects: [
        {
          id: 'algo',
          name: 'Algorithms',
          code: 'ALGO',
          subjectType: 'lecture',
          color: '#2b7fd4',
          targetPercentage: 75,
          isArchived: false,
          createdAt: '2026-01-01T00:00:00.000Z',
          schedule: EVERY_DAY
        }
      ],
      records
    })
  )
}

const stored = () => JSON.parse(window.localStorage.getItem(DATA_KEY) ?? '{}')
const onTodayScreen = () => screen.findByRole('heading', { name: 'Your semester' })

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(cleanup)

describe('today, with semester dates', () => {
  it('shows classes on a teaching day', async () => {
    seed([term()])
    mount()
    await onTodayScreen()

    expect(screen.getAllByRole('button', { name: 'Present' })).toHaveLength(1)
    expect(screen.queryByText(/add your semester dates/i)).toBeNull()
  })

  it('stops showing classes once the semester has ended', async () => {
    seed([term({ start: shiftKey(todayKey(), -120), end: shiftKey(todayKey(), -10) })])
    mount()
    await onTodayScreen()

    expect(screen.getByText('Semester over')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Present' })).toBeNull()
    expect(screen.getByRole('link', { name: /add next semester/i }).getAttribute('href')).toBe(
      '/settings?semester=new'
    )
  })

  it('says when the next semester begins', async () => {
    seed([
      term({ id: 'old', start: shiftKey(todayKey(), -120), end: shiftKey(todayKey(), -10) }),
      term({ id: 'new', label: 'Even semester', start: shiftKey(todayKey(), 20), end: shiftKey(todayKey(), 120) })
    ])
    mount()
    await onTodayScreen()

    expect(screen.getByText('Between semesters')).toBeTruthy()
    expect(screen.getByText(/Even semester begins/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Present' })).toBeNull()
  })

  it('names the break instead of listing classes', async () => {
    const today = todayKey()
    seed([term({ breaks: [{ label: 'Mid-semester break', start: shiftKey(today, -1), end: shiftKey(today, 2) }] })])
    mount()
    await onTodayScreen()

    expect(screen.getByText('Mid-semester break')).toBeTruthy()
    expect(screen.getByText(/Classes resume/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Present' })).toBeNull()
  })

  it('keeps a class that was marked on a day off', async () => {
    seed([term({ start: shiftKey(todayKey(), -120), end: shiftKey(todayKey(), -10) })], [record(todayKey())])
    mount()
    await onTodayScreen()

    const present = screen.getByRole('button', { name: 'Present' })
    expect(present.getAttribute('aria-pressed')).toBe('true')
  })

  it('asks for dates when none are set', async () => {
    seed([])
    mount()
    await onTodayScreen()

    const prompt = screen.getByRole('link', { name: /add your semester dates/i })
    expect(prompt.getAttribute('href')).toBe('/settings?semester=new')
    // Without dates the old behaviour holds: the timetable applies.
    expect(screen.getAllByRole('button', { name: 'Present' })).toHaveLength(1)
  })

  it('reads an account cached before semesters existed', async () => {
    seed([])
    const legacy = stored()
    delete legacy.profile.terms
    window.localStorage.setItem(DATA_KEY, JSON.stringify(legacy))

    mount()
    await onTodayScreen()
    expect(screen.getByRole('link', { name: /add your semester dates/i })).toBeTruthy()
  })
})

describe('settings, semesters', () => {
  it('opens the add form from a prompt link and saves the semester', async () => {
    seed([], [record(shiftKey(todayKey(), -3))])
    mount('/settings?semester=new')

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Add semester' })).toBeTruthy()

    const today = todayKey()
    fireEvent.change(within(dialog).getByLabelText(/^name$/i), { target: { value: 'Semester 5' } })
    fireEvent.change(within(dialog).getByLabelText(/first class/i), {
      target: { value: shiftKey(today, -100) }
    })
    fireEvent.change(within(dialog).getByLabelText(/last class/i), {
      target: { value: shiftKey(today, -2) }
    })
    // Every break the preset brought in is dropped, so the dates are ours.
    for (const remove of within(dialog).queryAllByRole('button', { name: /^remove /i })) {
      fireEvent.click(remove)
    }

    // A semester that has already started is not a reason to archive anything.
    expect(within(dialog).queryByText(/archive the/i)).toBeNull()

    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Add semester' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    // In the list, and again over the timeline of the running semester.
    expect((await screen.findAllByText('Semester 5')).length).toBeGreaterThan(0)
    expect(stored().profile.terms).toEqual([
      expect.objectContaining({ label: 'Semester 5', start: shiftKey(today, -100), end: shiftKey(today, -2) })
    ])
    expect(stored().subjects[0].isArchived).toBe(false)
  })

  it('refuses dates that overlap a saved semester', async () => {
    seed([term()])
    mount('/settings?semester=new')

    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/first class/i), {
      target: { value: shiftKey(todayKey(), 10) }
    })
    fireEvent.change(within(dialog).getByLabelText(/last class/i), {
      target: { value: shiftKey(todayKey(), 90) }
    })
    for (const remove of within(dialog).queryAllByRole('button', { name: /^remove /i })) {
      fireEvent.click(remove)
    }
    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Add semester' }))

    expect(await within(dialog).findByText(/^Overlaps Odd semester/)).toBeTruthy()
    expect(stored().profile.terms).toHaveLength(1)
  })

  it('archives last semester’s subjects when the next one is added', async () => {
    seed(
      [term({ start: shiftKey(todayKey(), -120), end: shiftKey(todayKey(), -10) })],
      [record(shiftKey(todayKey(), -20))]
    )
    mount('/settings?semester=new')

    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText(/first class/i), {
      target: { value: shiftKey(todayKey(), 14) }
    })
    fireEvent.change(within(dialog).getByLabelText(/last class/i), {
      target: { value: shiftKey(todayKey(), 120) }
    })
    for (const remove of within(dialog).queryAllByRole('button', { name: /^remove /i })) {
      fireEvent.click(remove)
    }

    // The subject has attendance, so it belongs to the semester that ended.
    const archive = within(dialog).getByRole('checkbox', { name: /archive the 1 current subject/i })
    expect((archive as HTMLInputElement).checked).toBe(true)

    await userEvent.setup().click(within(dialog).getByRole('button', { name: 'Add semester' }))

    await waitFor(() => expect(stored().subjects[0].isArchived).toBe(true))
    expect(stored().profile.terms).toHaveLength(2)
    // History is untouched.
    expect(stored().records).toHaveLength(1)
  })

  it('keeps the dates when other preferences are saved', async () => {
    seed([term()])
    mount('/settings')

    const user = userEvent.setup()
    const target = await screen.findByLabelText(/target %/i)
    await user.clear(target)
    await user.type(target, '80')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(stored().profile.defaultTargetPercentage).toBe(80))
    expect(stored().profile.terms).toHaveLength(1)
  })
})

describe('settings, marks on days off', () => {
  it('clears holidays left on breaks and after the semester, and nothing else', async () => {
    const day = (offset: number) => shiftKey(todayKey(), offset)
    const at = (recordDate: string, status: AttendanceRecord['status']) => ({
      ...record(recordDate, status),
      id: `r-${recordDate}-${status}`
    })

    seed(
      [
        term({
          start: day(-120),
          end: day(-10),
          breaks: [{ label: 'Mid-semester break', start: day(-50), end: day(-46) }]
        })
      ],
      [
        at(day(-48), 'holiday'), // in the break
        at(day(-5), 'cancelled'), // after the semester ended
        at(day(-47), 'present'), // in the break, but it counts
        at(day(-80), 'holiday'), // a real holiday on a teaching day
        at(day(-150), 'holiday') // before the first semester
      ]
    )
    mount('/settings')

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /clear 2 marks on days off/i }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Clear marks' }))

    await waitFor(() =>
      expect(stored().records.map((item: AttendanceRecord) => item.id).sort()).toEqual(
        [`r-${day(-47)}-present`, `r-${day(-80)}-holiday`, `r-${day(-150)}-holiday`].sort()
      )
    )
    expect(screen.queryByRole('button', { name: /on days off/i })).toBeNull()
  })
})

describe('calendar, with semester dates', () => {
  it('explains a day off and can still show its timetable', async () => {
    const today = todayKey()
    seed([term({ breaks: [{ label: 'Mid-semester break', start: today, end: today }] })])
    mount('/calendar')

    const user = userEvent.setup()
    await screen.findByRole('heading', { name: /^calendar$/i })
    const day = document.querySelector('button[aria-current="date"]') as HTMLButtonElement
    expect(day.getAttribute('aria-label')).toMatch(/Mid-semester break/)

    await user.click(day)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('No classes expected')).toBeTruthy()
    expect(within(dialog).queryByRole('button', { name: 'Present' })).toBeNull()

    await user.click(within(dialog).getByRole('button', { name: /show timetable/i }))
    expect(await within(dialog).findByRole('button', { name: 'Present' })).toBeTruthy()
  })
})

describe('onboarding, semester dates', () => {
  it('saves the semester chosen during setup', async () => {
    const user = userEvent.setup()
    mount('/onboarding')

    await user.click(await screen.findByRole('button', { name: /continue/i }))
    expect(await screen.findByRole('heading', { name: /when does your semester run/i })).toBeTruthy()
    // The institute's calendar is offered, with one semester already chosen.
    expect(screen.getByText(/IIITM Gwalior calendar/i)).toBeTruthy()
    expect(screen.getAllByRole('button', { pressed: true }).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: /^continue$/i }))
    await screen.findByRole('heading', { name: /add your subjects/i })
    await user.click(screen.getByRole('button', { name: /skip for now/i }))
    await onTodayScreen()

    expect(stored().profile.terms).toHaveLength(1)
    expect(stored().profile.terms[0].end >= todayKey()).toBe(true)
  })
})
