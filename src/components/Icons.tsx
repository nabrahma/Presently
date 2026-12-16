import type { SVGProps } from 'react'

// Each glyph uses a 16 × 16 grid. Separate paths let solid details overlap a
// hollow frame without punching holes through its edges.
function glyph(...paths: string[]) {
  return function Icon({ size = 16, ...props }: SVGProps<SVGSVGElement> & { size?: number }) {
    return (
      <svg
        aria-hidden
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="currentColor"
        shapeRendering="crispEdges"
        {...props}
      >
        {paths.map((d, i) => (
          <path key={i} fillRule="evenodd" d={d} />
        ))}
      </svg>
    )
  }
}

export const Check = glyph('M1 7h3v2h2V7h2V5h2V3h2V1h3v3h-2v2h-2v2H9v2H7v3H4v-2H2V9H1Z')
export const CheckCheck = glyph(
  'M0 7h2v2h2V7h2V5h2V3h2v3H8v2H6v2H4v2H2v-2H0Z',
  'M5 11h2v1h1v-2h2V8h2V6h2V4h2v3h-2v2h-2v2h-2v2H8v1H6v-1H5Z'
)
export const X = glyph('M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2Z')
export const Plus = glyph('M7 1h2v6h6v2H9v6H7V9H1V7h6Z')
export const Minus = glyph('M2 7h12v2H2Z')
const slash = 'M1 1h2v2h2v2h2v2h2v2h2v2h2v2h2v2h-2v-2h-2v-2H9V9H7V7H5V5H3V3H1Z'
const ring =
  'M5 1h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2ZM5 3v1H4v1H3v6h1v1h1v1h6v-1h1v-1h1V5h-1V4h-1V3Z'
export const Ban = glyph(ring, slash)
export const CircleSlash = Ban
export const Sun = glyph(
  'M6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1ZM7 0h2v3H7ZM7 13h2v3H7ZM0 7h3v2H0ZM13 7h3v2h-3ZM2 2h2v2H2ZM12 2h2v2h-2ZM2 12h2v2H2ZM12 12h2v2h-2Z'
)
export const ChevronLeft = glyph('M9 2h3v2h-2v2H8v2H6v1h2v2h2v2h2v2H9v-2H7v-2H5V9H3V7h2V5h2V3h2Z')
export const ChevronRight = glyph('M4 2h3v1h2v2h2v2h2v2h-2v2H9v2H7v2H4v-2h2v-2h2V9h2V8H8V6H6V4H4Z')
export const ArrowRight = glyph('M1 7h10V6H9V4H7V2h3v2h2v2h2v1h1v2h-1v1h-2v2h-2v2H7v-2h2v-2h2V9H1Z')
export const ArrowUpRight = glyph('M4 2h10v10h-2V6h-2v2H8v2H6v2H4v2H2v-3h2V9h2V7h2V5h2V4H4Z')
export const Play = glyph('M3 1h2v1h2v2h3v1h2v2h2v2h-2v2h-2v1H7v2H5v1H3Z')
export const Loader2 = glyph(
  'M6 0h4v3H6ZM12 2h2v2h-2ZM13 7h3v2h-3ZM12 12h2v2h-2ZM7 13h2v3H7ZM2 12h2v2H2ZM0 7h3v2H0Z'
)
const calendar = 'M1 3h3V1h2v2h4V1h2v2h3v12H1Zm2 4v6h10V7Z'
export const CalendarDays = glyph(calendar, 'M5 9h2v2H5Zm4 0h2v2H9Z')
export const CalendarOff = glyph(calendar, slash)
export const CalendarCheck = glyph(calendar, 'M4 9h2v1h2V9h2V7h2v3h-2v1H8v1H6v-1H4Z')
export const CalendarRange = glyph(calendar, 'M5 9h6v2H5Z')
export const CalendarClock = glyph(ring, 'M7 4h2v4h3v2H7Z')
export const History = glyph(
  'M1 1h2v2h2V1h7v2h2v2h1v7h-2v2h-2v1H5v-1H3v-2H2v-2h2v2h2v1h5v-1h2V5h-2V3H6v1H5v1h2v2H1Z',
  'M7 5h2v3h2v2H7Z'
)
export const Layers = glyph(
  'M6 1h4v1h2v1h2v1h2v2h-2v1h-2v1h-2v1H6V8H4V7H2V6H0V4h2V3h2V2h2Z',
  'M1 8h2v1h2v1h6V9h2V8h2v2h-2v1h-2v1H5v-1H3v-1H1ZM1 11h2v1h2v1h6v-1h2v-1h2v2h-2v1h-2v1H5v-1H3v-1H1Z'
)
export const BookOpen = glyph('M0 2h6v1h1v1h2V3h1V2h6v12h-6v1H6v-1H0ZM2 4v8h4v1h1V5H6V4ZM14 4h-4v1H9v8h1v-1h4Z')
export const GraduationCap = glyph(
  'M6 2h4v1h3v1h3v2h-1v6h-1V7h-2v1h-2v1H6V8H4V7H2V6H0V4h3V3h3ZM3 9h2v1h6V9h2v3h-2v1H5v-1H3Z'
)
export const FlaskConical = glyph('M5 1h6v2h-1v4h1v2h2v2h1v4H2v-4h1V9h2V7h1V3H5ZM7 3v5H6v2h4V8H9V3Z')
export const Coffee = glyph('M1 5h14v6h-4v2H9v1H3v-1H1ZM3 7v5h6V7ZM11 7v2h2V7ZM3 1h2v3H3ZM7 1h2v3H7Z')
export const TriangleAlert = glyph(
  'M7 1h2v2h1v2h1v2h2v2h1v2h1v2h1v2H0v-2h1v-2h1V9h1V7h2V5h1V3h1ZM7 4v2H6v2H5v2H4v2H3v1h10v-1h-1v-2h-1V8h-1V6H9V4Z',
  'M7 6h2v4H7ZM7 11h2v1H7Z'
)
const eye =
  'M5 3h6v1h2v1h1v1h2v4h-2v1h-1v1h-2v1H5v-1H3v-1H2v-1H0V6h2V5h1V4h2ZM5 5v1H4v1H2v2h2v1h1v1h6v-1h1V9h2V7h-2V6h-1V5ZM6 6h4v4H6Z'
export const Eye = glyph(eye)
export const EyeOff = glyph(eye, slash)
export const KeyRound = glyph('M8 1h6v1h1v6h-1v1H9v1H7v2H5v3H1v-4h2V9h2V7h2V2h1ZM10 3v3h3V3Z')
const mail = 'M0 2h16v12H0ZM2 5v7h12V5h-1v1h-2v2H9v1H7V8H5V6H3V5ZM5 4v1h2v1h2V5h2V4Z'
export const Mail = glyph(mail)
export const MailCheck = glyph(mail, 'M10 11h1v1h1v-1h2V9h2v3h-2v2h-1v1h-2v-1h-1Z')
export const UserRound = glyph(
  'M5 1h6v1h1v5h-1v1H5V7H4V2h1ZM6 3v3h4V3ZM4 9h8v1h2v1h1v4H1v-4h1v-1h2ZM4 11v1H3v1h10v-1h-1v-1Z'
)
export const Users = glyph(
  'M2 2h6v6H2ZM4 4v2h2V4ZM1 9h8v1h1v5H0v-5h1ZM2 11v2h6v-2ZM10 2h4v6h-4V6h2V4h-2ZM11 9h4v1h1v5h-4v-2h2v-2h-3Z'
)
export const Smartphone = glyph('M3 0h10v16H3ZM5 2v9h6V2ZM7 12v2h2v-2Z')
export const Trash2 = glyph('M1 3h4V1h6v2h4v2H1ZM3 6h10v9H3ZM5 7v6h2V7ZM9 7v6h2V7Z')
export const Download = glyph('M7 1h2v6h2V5h2v3h-2v2H9v2H7v-2H5V8H3V5h2v2h2ZM1 11h2v2h10v-2h2v4H1Z')
export const LogOut = glyph('M1 1h7v2H3v10h5v2H1ZM5 7h7V6h-2V4h2v1h2v2h2v2h-2v2h-2v1h-2v-2h2V9H5Z')
export const Pencil = glyph(
  'M10 1h3v1h1v1h1v3h-2V5h-2V3h-1ZM1 10h2V8h2V6h2V4h2v1h1v1h1v1h1v2h-2v2H8v2H6v2H1ZM3 11v2h2v-2Z'
)
export const Eraser = glyph(
  'M1 8h2V6h2V4h2V2h4v2h2v2h2v3h-2v2h-2v2h4v2H5v-2H3v-2H1ZM4 8v2h1v2h2v1h1v-1h2v-2H8V8H6V7H5v1Z'
)
const archive = 'M0 1h16v5h-1v9H1V6H0ZM2 3v1h12V3ZM3 6v7h10V6Z'
export const Archive = glyph(archive, 'M6 8h4v2H6Z')
export const ArchiveRestore = glyph(archive, 'M7 7h2v1h2v2H9v2H7v-2H5V8h2Z')
