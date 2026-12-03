import { cn } from '../lib/cn'
import type { AttendanceRecord } from '../types'

/**
 * A subject's classes as a field of clay spheres, newest last: white for one
 * attended, coral for one missed, an outline for one that never happened.
 *
 * It is the same history the list below spells out, shown as a shape, so a
 * run of misses is visible before a single number is read. The accessible
 * name carries the counts, since the shape itself says nothing to a screen
 * reader.
 */
export function ClayTally({
  records,
  limit = 40,
  size = 'md',
  className
}: {
  records: AttendanceRecord[]
  limit?: number
  /** Small spheres fit a tile; medium ones fill a screen's title block. */
  size?: 'sm' | 'md'
  className?: string
}) {
  const ordered = [...records]
    .sort((a, b) =>
      a.recordDate === b.recordDate
        ? a.sessionIndex - b.sessionIndex
        : a.recordDate.localeCompare(b.recordDate)
    )
    .slice(-limit)

  if (ordered.length === 0) return null

  const count = (status: AttendanceRecord['status']) =>
    ordered.filter((record) => record.status === status).length
  const off = count('cancelled') + count('holiday')

  return (
    <div
      role="img"
      aria-label={`Last ${ordered.length} ${ordered.length === 1 ? 'class' : 'classes'}: ${count('present')} attended, ${count('absent')} missed${off ? `, ${off} off` : ''}`}
      className={cn('flex flex-wrap', size === 'sm' ? 'gap-1' : 'gap-2', className)}
    >
      {ordered.map((record) => (
        <span
          key={record.id}
          className={cn(
            size === 'sm' ? 'h-3.5 w-3.5 shrink-0' : 'h-6 w-6 shrink-0 md:h-7 md:w-7',
            record.status === 'present' && 'clay',
            record.status === 'absent' && 'clay-coral',
            (record.status === 'cancelled' || record.status === 'holiday') && 'clay-ghost'
          )}
        />
      ))}
    </div>
  )
}
