import { useMemo } from 'react'
import { attendanceStats, normalizeTarget, type AttendanceStats } from './attendanceMath'
import { forecast, forecastTerm, verdictFor, type Forecast, type Verdict } from './forecast'
import { useStore } from './store'
import { useTodayKey } from './useTodayKey'
import type { AttendanceRecord, Subject, Term } from '../types'

export interface SubjectOutlook {
  subject: Subject
  records: AttendanceRecord[]
  stats: AttendanceStats
  /** Null without semester dates, or once the last semester has ended. */
  outlook: Forecast | null
  verdict: Verdict
}

const NO_TERMS: Term[] = []

/** Worst first: the subject that needs attention is the one read first. */
const SEVERITY: Record<Verdict, number> = { lost: 0, no: 1, last: 2, safe: 3, unknown: 4 }

function gap({ stats, subject }: SubjectOutlook) {
  if (stats.total === 0) return Infinity
  return (stats.present / stats.total) * 100 - normalizeTarget(subject.targetPercentage)
}

export function compareOutlooks(a: SubjectOutlook, b: SubjectOutlook) {
  return (
    SEVERITY[a.verdict] - SEVERITY[b.verdict] ||
    gap(a) - gap(b) ||
    a.subject.name.localeCompare(b.subject.name)
  )
}

/**
 * Every subject's standing and forecast, from one pass over the records, so
 * Today and Subjects can never disagree about a number.
 */
export function useOutlooks() {
  const { subjects, records, profile } = useStore()
  const today = useTodayKey()
  const terms = profile?.terms ?? NO_TERMS

  return useMemo(() => {
    const bySubject = new Map<string, AttendanceRecord[]>()
    for (const record of records) {
      const list = bySubject.get(record.subjectId)
      if (list) list.push(record)
      else bySubject.set(record.subjectId, [record])
    }

    const list: SubjectOutlook[] = subjects.map((subject) => {
      const own = bySubject.get(subject.id) ?? []
      const stats = attendanceStats(own, subject.targetPercentage)
      const outlook = forecast(subject, stats, terms, today, own)
      return { subject, records: own, stats, outlook, verdict: verdictFor(stats, outlook) }
    })

    return {
      list,
      byId: new Map(list.map((entry) => [entry.subject.id, entry])),
      term: forecastTerm(terms, today),
      today
    }
  }, [subjects, records, terms, today])
}
