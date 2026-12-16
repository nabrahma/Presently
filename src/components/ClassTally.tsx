import { cn } from '../lib/cn'
import type { AttendanceRecord } from '../types'

import { Check, Minus, X } from './Icons'

/** A chronological grid of the most recent sessions with a spoken summary. */
export function ClassTally({
  records,
  limit = 40,
  compact = false,
  className
}: {
  records: AttendanceRecord[]
  limit?: number
  compact?: boolean
  className?: string
}) {
  const ordered = [...records]
    .sort((a, b) =>
      a.recordDate === b.recordDate ? a.sessionIndex - b.sessionIndex : a.recordDate.localeCompare(b.recordDate)
    )
    .slice(-limit)

  if (ordered.length === 0) return null

  const count = (status: AttendanceRecord['status']) => ordered.filter((record) => record.status === status).length
  const off = count('cancelled') + count('holiday')

  return (
    <span
      role="img"
      aria-label={`Last ${ordered.length} ${ordered.length === 1 ? 'class' : 'classes'}: ${count('present')} attended, ${count('absent')} missed${off ? `, ${off} off` : ''}`}
      className={cn('flex flex-wrap', compact ? 'gap-1' : 'gap-2', className)}
    >
      {ordered.map((record) => (
        <span
          key={record.id}
          className={cn(
            compact ? 'size-5 border border-ink [&>svg]:size-3.5' : 'h-6 w-6 md:h-7 md:w-7',
            'grid place-items-center text-night',
            record.status === 'present' && 'bg-lime',
            record.status === 'absent' && 'bg-coral',
            (record.status === 'cancelled' || record.status === 'holiday') && 'bg-night-line text-snow'
          )}
        >
          {record.status === 'present' ? <Check /> : record.status === 'absent' ? <X /> : <Minus />}
        </span>
      ))}
    </span>
  )
}
