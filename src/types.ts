export type AttendanceStatus = 'present' | 'absent' | 'cancelled' | 'holiday'
export type SubjectType = 'lecture' | 'lab' | 'tutorial'

export interface Profile {
  id: string
  branch: string
  semester: number
  defaultTargetPercentage: number
  fullName?: string
  /**
   * The signup trigger creates a profile row with empty details, so the row
   * existing is not proof that setup finished. This flag is that proof.
   */
  onboarded: boolean
  /**
   * When classes actually run. Empty means no dates were given, and the
   * timetable then applies to every week, as it did before terms existed.
   */
  terms: Term[]
}

/** A stretch inside a term with no regular classes: exams, a mid-sem break. */
export interface TermBreak {
  label: string
  /** First day without classes, `yyyy-MM-dd`. */
  start: string
  /** Last day without classes, inclusive. */
  end: string
}

/**
 * One semester's teaching period. Only the days classes run matter for
 * attendance, so `end` is the last day of classes rather than of exams.
 */
export interface Term {
  id: string
  label: string
  start: string
  end: string
  breaks: TermBreak[]
  /** Projected from an earlier year's calendar rather than published. */
  estimated?: boolean
}

export interface ScheduleItem {
  weekday: number
  sessionsPerDay: number
}

export interface Subject {
  id: string
  name: string
  code?: string
  subjectType: SubjectType
  color: string
  targetPercentage: number
  isArchived: boolean
  schedule: ScheduleItem[]
  createdAt: string
}

export interface AttendanceRecord {
  id: string
  subjectId: string
  recordDate: string
  sessionIndex: number
  status: AttendanceStatus
  createdAt: string
  updatedAt: string
}

export interface AppData {
  profile: Profile | null
  subjects: Subject[]
  records: AttendanceRecord[]
}

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['present', 'absent', 'cancelled', 'holiday']

export const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  cancelled: 'Cancelled',
  holiday: 'Holiday'
}

/** Short forms for the compact daily control, kept unambiguous. */
export const STATUS_SHORT: Record<AttendanceStatus, string> = {
  present: 'P',
  absent: 'A',
  cancelled: 'C',
  holiday: 'H'
}

export const SUBJECT_TYPE_LABELS: Record<SubjectType, string> = {
  lecture: 'Lecture',
  lab: 'Lab',
  tutorial: 'Tutorial'
}

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/**
 * Subject colours are used as small identifying marks rather than fills, so the
 * set favours hues that stay distinguishable against both themes.
 */
export const SUBJECT_COLORS = [
  '#e2503a',
  '#e08a1e',
  '#c9a227',
  '#5c9e31',
  '#1f8a4c',
  '#0f9b8e',
  '#2b7fd4',
  '#4f5bd5',
  '#7c4dcc',
  '#b3439b',
  '#d43f6f',
  '#7a6a58'
]

export const BRANCHES = [
  'CSE',
  'ECE',
  'EEE',
  'Mechanical',
  'Civil',
  'Mathematics & Scientific Computing',
  'IPG-IT',
  'Other'
]

export const MIN_TARGET = 1
export const MAX_TARGET = 100
export const MIN_SEMESTER = 1
export const MAX_SEMESTER = 12
export const MAX_SESSIONS_PER_DAY = 8
export const MAX_SUBJECT_NAME_LENGTH = 80
export const MAX_SUBJECT_CODE_LENGTH = 16
export const MAX_TERM_LABEL_LENGTH = 40
export const MAX_BREAKS_PER_TERM = 20
export const MAX_TERMS = 40
/** Room for a college that runs year-long courses; anything longer is a typo. */
export const MAX_TERM_DAYS = 366
