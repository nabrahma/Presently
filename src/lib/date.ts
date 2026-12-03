/**
 * Attendance is recorded against the calendar day the student actually lived,
 * so every date key here is derived from local time.
 *
 * `new Date().toISOString().slice(0, 10)` is the classic trap: east of UTC it
 * returns yesterday for any local time before the UTC offset, so an 8am check-in
 * in India (UTC+5:30) would silently land on the wrong day.
 */

const pad = (value: number) => String(value).padStart(2, '0')

/** `yyyy-MM-dd` for a Date, using its local calendar day. */
export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** `yyyy-MM-dd` for today, in the device's timezone. */
export function todayKey(): string {
  return dateKey(new Date())
}

/**
 * Parse a `yyyy-MM-dd` key back into a Date at local noon.
 *
 * Noon rather than midnight keeps the day stable across daylight-saving
 * transitions, where a local midnight can legitimately not exist.
 */
export function keyToDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  if (!year || !month || !day) return new Date(NaN)
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

/** True when `key` is a well-formed calendar date that actually exists. */
export function isValidDateKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false
  const parsed = keyToDate(key)
  return !Number.isNaN(parsed.getTime()) && dateKey(parsed) === key
}

/** True when the key refers to a day after today. Future days cannot be marked. */
export function isFutureKey(key: string): boolean {
  return key > todayKey()
}

/** Shifts a date key by whole days, staying on the local calendar. */
export function shiftKey(key: string, days: number): string {
  const date = keyToDate(key)
  date.setDate(date.getDate() + days)
  return dateKey(date)
}

/** Whole calendar days from `from` to `to`; negative when `to` comes first. */
export function daysBetween(from: string, to: string): number {
  // Both are local noon, so a DST hour in between rounds away.
  return Math.round((keyToDate(to).getTime() - keyToDate(from).getTime()) / 86_400_000)
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/**
 * e.g. "27 Jul – 20 Nov 2026", or "31 Dec 2026 – 20 Apr 2027" across a year.
 *
 * Fixed English, like the dates in a subject's history, because these sit in
 * the same mono readouts and have to stay the same width on every device.
 */
export function formatRange(start: string, end: string): string {
  const [startYear, startMonth, startDay] = start.split('-').map(Number)
  const [endYear, endMonth, endDay] = end.split('-').map(Number)
  const head = `${startDay} ${MONTHS[startMonth - 1]}`
  const tail = `${endDay} ${MONTHS[endMonth - 1]} ${endYear}`
  if (start === end) return tail
  return startYear === endYear ? `${head} – ${tail}` : `${head} ${startYear} – ${tail}`
}

/** e.g. "Jul–Nov 2026", or "Dec 2026–Apr 2027": a name for a term nobody named. */
export function monthSpan(start: string, end: string): string {
  const [startYear, startMonth] = start.split('-').map(Number)
  const [endYear, endMonth] = end.split('-').map(Number)
  if (startYear !== endYear) {
    return `${MONTHS[startMonth - 1]} ${startYear}–${MONTHS[endMonth - 1]} ${endYear}`
  }
  if (startMonth === endMonth) return `${MONTHS[startMonth - 1]} ${startYear}`
  return `${MONTHS[startMonth - 1]}–${MONTHS[endMonth - 1]} ${endYear}`
}

/*
  The launch screen needs exactly two date labels. Intl is built into the
  browser and costs nothing to ship, which keeps the whole date library off
  the critical path — it now loads only with the calendar.
*/
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long' })
const dayMonthFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long' })

/** e.g. "Wednesday" */
export function formatWeekday(date: Date): string {
  return weekdayFormat.format(date)
}

/** e.g. "29 July" */
export function formatDayMonth(date: Date): string {
  return dayMonthFormat.format(date)
}
