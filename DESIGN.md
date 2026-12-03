# Presently — Technical Design

## What this is

A personal attendance tracker, mobile-first, installable, backed by a private account. It covers subject timetables, a one-tap daily check-in, calendar backfilling, and the per-subject safety margin against a target. Every subject is judged on its own, as colleges judge it; there is no pooled overall figure.

It deliberately excludes institution integrations, social features, notifications, native apps, and anything resembling a timetable-scheduling engine.

## Constraints

- Personal-scale software, deployed as a static site with a hosted Postgres behind it.
- The device's local calendar day is the authority for what "today" means.
- Offline support means: read what you have, write optimistically, retry on reconnect. It is not a conflict-resolution system.
- Baselines, not stretch goals: a 360px viewport, keyboard and screen-reader access, colour never carrying meaning alone, per-user data isolation at the database level, and a small dependency footprint.

## Decisions

| Decision | Alternatives | Reason |
| --- | --- | --- |
| Vite React client talking straight to Supabase | Custom backend; IndexedDB-only | Meets the auth and privacy requirements with the least to maintain. |
| Hand-rolled store with an outbox | TanStack Query; Redux | The hard part here is offline write ordering, not caching. An outbox models that directly; a query cache would sit beside it rather than solve it. |
| Tailwind v4 over CSS custom properties | Hand-written CSS; a component library | One token layer defines the palette; utilities compose it. The colour system stays a single source of truth and the bundle stays small. |
| Vaul for sheets | A hand-rolled dialog; Radix directly | Drag-to-dismiss is the single biggest thing separating an installed app from a website. Vaul wraps Radix Dialog, so focus trapping, Escape and scroll lock come with it. |
| Motion for transitions | CSS transitions | A shared-element indicator that slides between tabs cannot be expressed in CSS without duplicating layout maths. |
| Dark only | A theme switcher | The product has one visual identity. A second theme doubles the surface to design, test and get wrong, for a preference this app does not need. |
| Persistent layout route for the shell | A wrapper each screen imports | A wrapper remounts the header and dock on every navigation, which is what makes a PWA read as a website. |
| Pure, shared attendance module | Per-screen calculation | Guarantees every screen shows the same number and makes the formulas directly testable. |
| Integer arithmetic in the maths module | Fractional target | `0.75 × 20` is `14.999999999999998` in floating point, which silently breaks the exactly-on-target case. |
| Semester dates as a JSON column on the profile | A `terms` table | A person has a handful of terms, always read and written together. Riding on the profile row means they sync through the existing path with no new outbox kind, and the client sanitises them on the way in either way. |
| Projected calendars in whole weeks | Same date next year | Classes begin on a weekday. A whole-week shift keeps a Monday start on a Monday. Taking the week count closest to the elapsed years stops drift from building up. |

## Interface

Two surfaces carry every screen. The night canvas holds the screen's title and
its headline figures; a white paper sheet rises over it and holds the work. The
split tells you where to look: read the black, act on the white.

- **Titles** are set large in Plus Jakarta Sans, a heavy word against a light
  italic one ("Every / subject"). Each line is meant to stay one line, so the
  size is worked out from the widest line against the block's own width with
  container units, rather than fixed and left to wrap on a 360px phone.
- **Figures** sit under small italic captions in a row split by hairlines. They
  use tabular numerals so a changing digit never shifts its neighbours.
- **The main action** sits in a notch cut into the sheet's top corner: a black
  tab with a lime button, joined to the sheet by inverse corners.
- **Stamps** are rotating circles of text. On Today and on each subject their
  colour is the state: lime on track, coral catching up, violet nothing to do. They are decorative and
  hidden from assistive technology; the same state is always written in words
  nearby.
- **Spheres** stand for classes: white for present, coral for absent, a dashed
  ring for cancelled or a holiday. The row carries one text label with the
  counts, so it reads as a single image rather than forty.

Colour never carries meaning alone. The selected state in any control is also
the only filled one, and every stamp and sphere has a written equivalent, so the
app still reads in greyscale and to a screen reader. Text colours on the white
sheet use deeper shades of each accent so they clear contrast on paper.

The shell pins itself to the viewport with exactly one scroll region inside it.
The page itself never scrolls, which removes the rubber-band bounce that gives a
PWA away.

## Widths and pointers

Three tiers, with the phone as the baseline: under 768px it is a bottom dock and
a single column; from 768px that same navigation becomes a sidebar rail and
subjects become a card grid; from 1024px each subject splits into a sticky
summary beside its history.

The navigation is one element that restyles, not a phone copy plus a desktop
copy. Two sets of links would mean two identical menus in the accessibility
tree, and a test asserts there is only ever one.

Two decisions are keyed to the pointer rather than the width, because that is
what they are really about:

- Suppressing text selection and tap highlights is what stops a phone feeling
  like a web page, and is exactly wrong on a desktop where selecting and copying
  is expected. It applies to coarse pointers only.
- The modal is a draggable drawer on touch and a centred dialog with a mouse.
  That is a difference in behaviour rather than appearance, so it is a branch in
  the markup rather than a media query in CSS. Both sit on Radix Dialog, so
  focus trapping and Escape behave identically either way.

Content stops widening before the viewport does. A data row stretched across a
1600px display is unreadable, so the reading column caps and centres.

## Architecture

React Router owns the routes behind a shared authenticated shell, mounted once
as a layout route so the chrome survives navigation. Today ships in the entry
chunk because it is the reason the app gets opened; every other screen is
loaded on first visit, which keeps the drawer and calendar libraries off the
launch path. Access control has three distinct states — loading, unauthenticated, setup-incomplete — and never collapses them, because collapsing "loading" into "unauthenticated" is what previously pushed returning users back through onboarding.

The store holds one `AppData` value, persists it per account, and mirrors it into refs so background work reads committed state rather than a stale closure. Writes are optimistic; failures mark the entity dirty in an outbox and surface a toast. The outbox stores references rather than payloads, so replays always send current values.

Timetable expansion is shared between the check-in and the calendar, and folds in records whose sessions no longer match the schedule — otherwise changing a timetable mid-term would hide already-marked classes from the only screen that can correct them.

## Semesters

A timetable says which weekdays a subject meets, not which weeks. On its own it kept producing classes through exam weeks, mid-semester breaks and the whole vacation after a semester ended. Terms supply the missing half. A date is either a teaching day, a break, or outside every term, and the timetable applies only on a teaching day. With no terms at all, every week counts, which is how the app behaved before terms existed.

A term ends on its last day of classes, not its last exam, because attendance only concerns classes. Records are never filtered by term: a class that met on a break and was marked stays visible and counted. The calendar can show a day off's timetable on request, for exactly that case.

ABV-IIITM Gwalior's published calendars live in `academicCalendar.ts`. Each one's mid-semester exam week and mid-semester break are entered as breaks. Later semesters are projected from the latest published one of the same kind, in whole weeks. The check that the method holds: moved forward one year, July 2026's calendar lands on 26 July 2027, the start the institute has since announced. A projected term is marked as an estimate in the form and in Settings.

Adding a semester that starts in the future offers to archive the current subjects. It is ticked by default when those subjects already have attendance, because that means they belong to an earlier semester.

Before semesters existed, the check-in offered classes on every break and through the vacation, and marking them Holiday or Cancelled was the only way to keep them from counting. Settings offers to clear those marks: holiday and cancelled marks in a break, between semesters, or after the last one. They never counted, so no figure changes. Present and absent marks on a day off are never included, since one may be a makeup class. Days before the first recorded semester are left alone, because nothing says whether an unrecorded earlier semester had classes then.

## Write durability

The store keeps its authoritative values in refs and mirrors them into React,
not the other way round. Async work reads them the instant a mutation happens,
long before a render commits — deriving them from an effect meant that signing
in and loading in the same tick observed a null user and an empty queue, so
pending work was skipped and the fetch that followed erased it.

Three rules follow from that, and together they are what makes a mark survive
the app being closed a moment later:

1. A mutation writes the value, the queue entry and both storage keys
   synchronously. Effects can be beaten by a frozen or killed process.
2. The queue entry is created before the request is sent and cleared only on a
   confirmed response, so an aborted request is indistinguishable from a failed
   one and both are retried.
3. A load flushes the queue first, then lays anything still queued back over
   the server's answer. Remote data can never overwrite an unsent local change.

Access tokens expire while an installed app sits closed, so the session is
refreshed before any query on launch and on resume, and a write rejected for an
aged-out token is refreshed and retried once. That failure is routine and is
handled rather than reported.

## Data integrity

Row Level Security scopes every table to its owner. A trigger additionally rejects attendance filed against a subject belonging to someone else, and rejects dates in the future. Constraints cover blank names, colour format, target range, session counts, and length limits, so the client is not the only thing standing between a typo and the database.

## Testing

Attendance formulas are verified against the worked examples and by exhaustive sweeps asserting each answer is correct *and* minimal. Date handling is tested across timezone offsets, DST, leap years and month boundaries. CSV output is checked for quote escaping, newline flattening and spreadsheet formula injection. Render tests drive real flows — onboarding, marking a class, replacing a status, validation failures, persistence across a reload, corrupted cache recovery, and dialog focus behaviour.

## Formula note

The original specification's first worked example has an arithmetic slip: with 12 present out of 17 counted classes at a 75% target, the required run is `ceil((0.75 × 17 − 12) / 0.25) = 3`, not 1. The implementation follows the stated formula, which the verifiable `15 / 20 = 75%` result confirms.
