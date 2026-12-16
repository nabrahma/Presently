import { useMemo } from 'react'
import { startOfWeek } from 'date-fns'
import { cn } from '../lib/cn'
import { dateKey, keyToDate, shiftKey } from '../lib/date'
import { forecastTerm } from '../lib/forecast'
import { dayStatus, hasClasses, termName } from '../lib/term'
import type { AttendanceRecord, Subject, Term } from '../types'
import { useDayMarks } from './MonthGrid'
import { PixelSprite } from './Pixel'

type Cell =
  | { kind: 'outside'; key: string }
  | { kind: 'kept' | 'missed' | 'off'; key: string }
  | { kind: 'unmarked' | 'ahead' | 'rest'; key: string }

/**
 * The whole semester at once: one cell for every day, a week to a column.
 * Days still to come are dots; a day with classes kept grows a flower, a day
 * with one missed shows a coral cross. Over a semester the dots fill in, and
 * the page becomes a picture of how it went.
 */
export function SemesterGarden({
  terms,
  records,
  subjects,
  today,
  className
}: {
  terms: Term[]
  records: AttendanceRecord[]
  subjects: Subject[]
  today: string
  className?: string
}) {
  const marks = useDayMarks(records)
  const term = forecastTerm(terms, today) ?? [...terms].sort((a, b) => b.end.localeCompare(a.end))[0] ?? null
  const weekdays = useMemo(
    () => new Set(subjects.filter((subject) => !subject.isArchived).flatMap((subject) => subject.schedule.map((item) => item.weekday))),
    [subjects]
  )

  const { cells, kept, missed, ahead } = useMemo(() => {
    // Without dates, the garden is the last eighteen weeks up to today.
    const start = term ? term.start : shiftKey(today, -7 * 17)
    const end = term ? term.end : today
    const first = dateKey(startOfWeek(keyToDate(start), { weekStartsOn: 1 }))
    const list: Cell[] = []
    let kept = 0
    let missed = 0
    let ahead = 0

    for (let key = first, guard = 0; guard < 400; key = shiftKey(key, 1), guard += 1) {
      if (key > end && keyToDate(key).getDay() === 1) break
      if (key < start || key > end) {
        list.push({ kind: 'outside', key })
        continue
      }
      const mark = marks.get(key)
      if (mark === 'present') {
        kept += 1
        list.push({ kind: 'kept', key })
      } else if (mark === 'absent') {
        missed += 1
        list.push({ kind: 'missed', key })
      } else if (mark === 'off') {
        list.push({ kind: 'off', key })
      } else {
        const teaching = hasClasses(dayStatus(terms, key)) && weekdays.has(keyToDate(key).getDay())
        if (!teaching) list.push({ kind: 'rest', key })
        else if (key < today) list.push({ kind: 'unmarked', key })
        else {
          ahead += 1
          list.push({ kind: 'ahead', key })
        }
      }
    }
    return { cells: list, kept, missed, ahead }
  }, [term, today, marks, terms, weekdays])

  const summary = `${kept} ${kept === 1 ? 'day' : 'days'} kept, ${missed} with a class missed, ${ahead} class ${ahead === 1 ? 'day' : 'days'} to go.`

  return (
    <section aria-labelledby="garden" className={cn('panel flex flex-col bg-night-raised px-4 pt-4 pb-4 md:px-6', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="garden" className="poster text-[1.125rem]">
          {term ? termName(term) : 'Recent weeks'}
        </h2>
        <p className="mono-label text-snow-faint">
          {kept + ahead === 0 ? (
            'Day by day'
          ) : (
            <>
              <span className="text-lime">{kept}</span> kept · <span className="text-snow">{ahead}</span> to go
            </>
          )}
        </p>
      </div>

      <div
        role="img"
        aria-label={summary}
        className="mt-3.5 grid min-h-0 flex-1 grid-cols-7 gap-1 md:auto-cols-fr md:grid-flow-col md:grid-cols-none md:grid-rows-7"
      >
        {cells.map((cell) => (
          <span
            key={cell.key}
            className={cn(
              'relative grid min-h-6 place-items-center rounded-md',
              cell.key === today && 'ring-[1.5px] ring-snow'
            )}
          >
            {cell.kind === 'kept' ? (
              <PixelSprite seed={cell.key} kind="present" className="h-[86%] max-h-7" />
            ) : cell.kind === 'missed' ? (
              <PixelSprite seed={cell.key} kind="absent" className="h-[70%] max-h-6" />
            ) : cell.kind === 'off' ? (
              <PixelSprite seed={cell.key} kind="off" className="h-[62%] max-h-5" />
            ) : cell.kind === 'ahead' ? (
              <span className="size-[5px] rounded-full bg-lime/55" />
            ) : cell.kind === 'unmarked' ? (
              <span className="size-[6px] rounded-full border border-snow-faint" />
            ) : cell.kind === 'rest' ? (
              <span className="size-[3px] rounded-full bg-snow-faint/40" />
            ) : null}
          </span>
        ))}
      </div>
    </section>
  )
}
