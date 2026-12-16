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
| Forecast from the timetable and the semester's dates | Margin from past records only | Students ask how many of the classes *left* they can miss. The past-only margin understated the room early in a semester and could advise a comeback longer than the semester itself. It remains as the fallback when no dates are set. |
| One hook computes every subject's standing | Each screen computes its own | Today and Subjects show the same verdicts and forecasts, from one pass over the records, so they can never disagree. |
| Lead Today with "Can I skip today?" | The date, or a summary of stats | The date is on the phone already. The question is why the app is opened, so its answer takes the hero slot. |

## Interface

Every screen answers the same three questions in the same order: where does this subject stand, how many classes are left, and how many of them can be missed. Today puts a fourth in front: can I skip today?

**Two kinds of colour.** A subject's colour is its *identity*: its route bullet, its line, its folder, drawn from twelve route colours bright enough to carry black labels. *State* is said separately, and always the same way:

| Colour | Means |
| --- | --- |
| Lime | Attended, safe to skip, inside the margin, selected |
| Amber | The last skip |
| Coral | Missed, don't skip, past the margin |
| Violet | Days off and breaks |

State colour is never alone: verdicts carry words and an arrow, routes have a spoken summary, and where a route crosses a subject-coloured folder it sits on a black inset so its colours keep their meaning.

**Type.** Archivo, one variable family: condensed and heavy for figures and display titles, normal width for headings and text. JetBrains Mono for small labels. Headings follow transit signage, a white line then a grey one. One text scale: 11, 12, 13, 14, 16 and 18 px, with card titles at 22–24 px.

**Pixels mean chosen or kept.** A selected option lights up as dots that merge into a solid (`led-fill`) and its label switches to Jersey 10 (`pixel-label`). A kept day grows a pixel flower, never in red or orange, which only ever mean a missed class; a missed one keeps a coral cross; a day off, a violet moon. The one figure a screen is about is lit on a dot-matrix panel. Nothing else is pixel art.

**Surfaces.** Black canvas for what is read; cream paper for what is acted on (the check-in, forms, a subject's index card and history). A handful of cards carry a halftone dot pool and film grain; the pool always sits behind no text.

**Components that carry the product:** the route bullet and route line, the verdict pair (skips left plus an arrow), the verdict chip, the dot-matrix figure, the pixel sprite, the semester garden, and the what-if planner.

**Motion.** Animate the figure that changed, only when it changed. State changes stay under 350 ms with `cubic-bezier(0.23, 1, 0.32, 1)` and zero-bounce springs. Routes draw and figures roll in once per session, not on every visit. Reduced motion is honoured in CSS and through `MotionConfig`, and nothing is communicated by motion alone.

**One screen at a time.** On a desktop every main screen fits the window, from a 1366×657 laptop to a 2560px display, with three subjects or nine. Content never stretches a page: when there is more of it, the list holds its size and scrolls inside its panel, its edge fading only on the side where there is more to see. On a short window the secondary pieces step aside (Coming up, a day's flower card, the subject facts) before anything is cut. The floating top bar and phone dock are opaque behind themselves and fade over a short band below, so content slides under them and is gone, with no hard line.

## Widths and pointers

The four navigation links move from a bottom dock to a top bar at 768px. A test checks that only one navigation menu appears in the accessibility tree. Subject cards go two-up at 768px. Today's check-in and semester list, a subject's scoreboard and its history, the calendar and settings all split into two columns at 1024px.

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
