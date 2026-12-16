<div align="center">

# Presently

### Attendance, without the mental arithmetic.

How many classes are left. How many you can miss.<br />
Where you stand right now. For every subject.

**[Try it now](https://presently-beta.vercel.app)** · **[Case study](docs/case-study.md)** · **[Run it yourself](#run-it-yourself)** · **[MIT licensed](LICENSE)**

<br />

<img src="docs/screenshots/today.png" width="250" alt="Today asks 'Can I skip today?' and answers with one figure, then lists the check-in and every subject worst first." />
&nbsp;&nbsp;
<img src="docs/screenshots/subject.png" width="250" alt="Discrete Mathematics at 62.5%: 18 classes left, none can be skipped, all 18 must be attended, drawn as a strip of the whole semester." />
&nbsp;&nbsp;
<img src="docs/screenshots/what-if.png" width="250" alt="The what-if planner: skipping 12 of the 28 classes left would finish at 69.4%, three skips too many." />

</div>

<br />

## The three numbers that matter.

Every student keeps the same running sum in their head: *if I skip this one, am I still safe?* Presently answers it, for each subject on its own, the way colleges count:

> **Where you are.** 85.7%, 18 of 21 attended.
>
> **What is left.** 28 classes until the semester ends, breaks taken out.
>
> **What you can miss.** 9 of those 28, and you still finish at 75%.

Give it your semester's dates once, and it counts every class still on the timetable. Without dates it still works, using the cautious figure: how many you could miss if no more classes ever happened.

Every class you attend raises your margin. Cancellations and holidays never change it.

<br />

## Can I skip today?

Open it in the morning and that is the first thing it answers: one figure for how many of today's classes are safe to skip, and a sentence naming the ones that are not.

Each class in the check-in shows what skipping it would cost before you decide: *can skip 9 of 28 left*, or *miss it and you drop to 58.8%*. Tap **Present**, **Absent**, **Cancelled** or **Holiday**, or **All present** for the rest. The numbers roll to their new values the moment you tap.

<br />

## See the whole semester at once.

<div align="center">
<img src="docs/screenshots/subjects.png" width="250" alt="Subjects, worst first: each card shows its verdict, percentage, a strip of the semester, and how many classes are left, can be skipped and must be attended." />
&nbsp;&nbsp;
<img src="docs/screenshots/today-checked.png" width="250" alt="Today after checking in: 'All checked in', with the semester list below." />
</div>

<br />

Every class of the semester is one cell on a strip: the ones you attended, the ones you missed, the ones still needed, and the ones free to miss. How much room you have reads off the shape before you read a number.

**Plan ahead.** The what-if planner spends skips for you before you spend them for real. Drag it to the week of the fest and see exactly where you would finish, and by how much a plan overshoots.

<br />

## Missed a day? Fill it in.

<div align="center">
<img src="docs/screenshots/calendar.png" width="250" alt="Calendar: December with a dot under each day showing whether classes were attended, missed or off." />
&nbsp;&nbsp;
<img src="docs/screenshots/day-sheet.png" width="250" alt="A day opened from the calendar, with All present and Day off shortcuts and a status choice for each class." />
</div>

<br />

The calendar shows your whole term at a glance: a dot under every day, coloured by what happened. Tap any past day to backfill it or correct a mistake. A holiday or a cancelled lecture is one tap. Neither is ever counted against you.

<br />

## Honest maths, not flattering maths.

- **Cancelled and Holiday never count.** They were never a chance to attend, so they never move your number.
- **Every subject on its own.** No overall percentage to hide a failing subject behind, and no adding margins together. Three spare in one subject and two in another is not five to spend anywhere.
- **Honest when it is too late.** If even attending every class left cannot reach the target, it says so, instead of advising a comeback run longer than the semester.
- **Exact to the class.** The formulas run in whole numbers, so being exactly on target never gets rounded into an off-by-one. That matters when the answer is "you can miss one more".

<br />

## Built for the way you actually use it.

**Offline first.** Mark attendance in a basement lecture hall with no signal. Every change is saved on your phone immediately and sent the moment you reconnect.

**Installs like an app.** Add it to your home screen. It opens full-screen, fast, with no browser chrome.

**Every screen size.** A bottom dock on phones, top navigation on tablets and a two-column dashboard on larger screens.

<img src="docs/screenshots/desktop.png" width="960" alt="Desktop: 'Can I skip today?' answered above the check-in, with the semester list beside it." />

**Your targets, your timetable.** Set a target for each subject, with a separate timetable for lectures, labs and tutorials. Archive a subject when the term ends.

**It knows when term is on.** Give each semester its first and last day of classes, plus any breaks such as exam weeks or a mid-semester break. Classes only appear on days they can actually happen, so the vacation after a semester no longer fills with classes nobody is taking. Today tells you when term starts again. ABV-IIITM Gwalior's published calendars are built in and take one tap. Semesters the institute has not published yet are estimated from the year before and marked as estimates. When you add the next semester, the last one's subjects can be archived in the same step. Holiday and cancelled marks left on breaks or in the vacation, from before the dates were set, clear in one tap.

**Your data leaves with you.** Export everything to CSV whenever you like.

<br />

## Private by design.

Sign in with a magic link or a password. Every record is locked to your account at the database level by Postgres row-level security, not just hidden in the interface. Sign out on a shared computer and everything stored on that device is wiped with you.

No ads. No trackers. Nothing to sell.

<br />

## Free. Open. Yours.

Presently is open source under the [MIT License](LICENSE). Read every line, run your own copy, fork it for your college, or build something new on top of it. Just keep the licence notice.

Found a bug or have an idea? [Open an issue](https://github.com/nabrahma/Presently/issues). Pull requests are welcome too: see [Contributing](#contributing).

<br />

---

<br />

## Run it yourself

It takes about a minute. You need Node.js 22 or newer.

```bash
git clone https://github.com/nabrahma/Presently.git
cd Presently
npm install
npm run dev
```

Open the URL Vite prints, normally `http://localhost:5173`.

No account is needed. Without Supabase credentials, Presently runs in local-only mode: every feature works, and your data stays in the browser. That is also the fastest way to try a change.

### Add accounts and sync

Copy the example environment file and fill it in:

```bash
cp .env.example .env.local
```

```dotenv
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

Only the publishable/anon key belongs in the browser. Never commit a service-role key, database password, or personal access token.

Apply the schema to a fresh project:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --dry-run
npx supabase db push
```

Then, under **Authentication → URL Configuration**, set your deployed URL as both the Site URL and an allowed redirect URL, and add `http://localhost:5173` for local development. Magic links will not return to the app without this.

Migrations live in [supabase/migrations/](supabase/migrations/): the [initial schema](supabase/migrations/20260728_initial_schema.sql), then [constraints, triggers and indexes](supabase/migrations/20260729_harden_schema.sql), then [semester dates](supabase/migrations/20261203_semester_terms.sql). Apply migrations before deploying code that depends on them.

### Deploy

Vercel deploys `main` automatically. For a manual release:

```bash
npx vercel --prod
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for Production, Preview and Development.

## Contributing

Before opening a pull request, run the full check:

```bash
npm run check     # typecheck, tests, production build
```

You can also run each step on its own: `npm run typecheck`, `npm test`, `npm run build`.

The test suite covers:

- the attendance maths, including float boundaries and unreachable targets
- local dates across timezones and DST
- CSV escaping and formula injection
- timetable expansion when a schedule changes mid-term
- semester dates: breaks, the gaps between terms, overlap checks, and projecting an institute calendar to later years
- the sync path against a stand-in server, including expired tokens and tokens the database rejects as issued in the future
- full render passes over onboarding, the daily check-in, validation, persistence and dialog focus

Bug fixes should come with a test that fails without the fix. [DESIGN.md](DESIGN.md) explains the decisions behind the code and the trade-offs each one made.

## Under the hood

<details>
<summary><strong>The maths</strong></summary>

<br />

Only Present and Absent count. Cancelled and Holiday are deliberately excluded, because they were never a chance to attend.

```text
percentage = round(P / (P + A) × 100, 1)
bunkable   = floor((P × 100 − target × T) / target)        where T = P + A
comeback   = ceil((target × T − P × 100) / (100 − target))
```

Both formulas are evaluated in integer space rather than with a fractional target. In floating point, `0.75 × 20` is `14.999999999999998`, which turns an exactly-on-target record into an off-by-one. That is a real difference when the answer is "you can miss one more".

`bunkable` assumes no more classes happen at all, so it needs no dates. It is the floor, and the figure shown when no semester dates are set.

With dates, the timetable gives `L`, the classes still to come (today's unmarked ones included, breaks excluded), and the forecast solves for the semester's end instead:

```text
canSkip    = floor((100 × (P + L) − target × (T + L)) / 100)   capped at L
mustAttend = L − canSkip
best       = (P + L) / (T + L)                                  if every class left is attended
```

A negative `canSkip` means the target is out of reach even attending everything left, and the app says so. The implementation is in [src/lib/forecast.ts](src/lib/forecast.ts).

Every figure is per subject, against that subject's own target. The Today summary ranks subjects with `standings` rather than pooling them: it shows the subject furthest below or closest to its target, and the *smallest* spare margin rather than a sum of margins. Whether a subject is on target is decided in integer space too, so 74.96% counts as below 75% even though it displays as 75.0.

The implementation is in [src/lib/attendanceMath.ts](src/lib/attendanceMath.ts). It is tested against the worked examples, plus exhaustive sweeps that check each answer is both correct and minimal.

</details>

<details>
<summary><strong>Architecture</strong></summary>

<br />

| Layer | Choice |
| --- | --- |
| Application | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4, with the palette defined once as CSS custom properties |
| Type | Jersey 10 and Plus Jakarta Sans, self-hosted |
| Motion | Motion, for rolling figures, verdict swaps, list re-ranking and the dock indicator |
| Sheets | Vaul, for drag-to-dismiss drawers |
| Icons | Hand-drawn SVG on a 16 × 16 grid |
| Auth and data | Supabase Auth, Postgres, Row Level Security |
| Offline and install | Workbox via vite-plugin-pwa |
| Hosting | Vercel |

```text
src/
  App.tsx              routes, access control, code splitting
  components/          shell, drawer, forms, gauges, data rows
  screens/             one file per route
  lib/
    attendanceMath.ts  pure, tested attendance calculations
    forecast.ts        classes left, skips allowed, the what-if maths
    date.ts            local-calendar date keys
    schedule.ts        timetable expansion for a given day
    csv.ts             export and escaping
    store.tsx          state, sync, and the offline outbox
supabase/migrations/   versioned database schema
```

</details>

<details>
<summary><strong>How it is meant to feel</strong></summary>

<br />

Presently is installed and opened for a few seconds a day, so it is built as an app rather than a page. The viewport is pinned and exactly one region scrolls. The header and navigation are a layout route that mounts once, so moving between tabs slides an indicator instead of repainting the chrome. The screens themselves swap instantly, as a native tab bar does, and every tab's code is fetched in the background after launch so even a first visit does not wait on the network. Safe areas are respected, and inputs are 16px so focusing one never zooms the layout.

Colour means state, never decoration: lime is attended or safe, amber is the last skip, coral is missed or not safe, violet is time off. Headings and text use Plus Jakarta Sans in sentence case; the pixel face Jersey 10 is kept for figures, where it reads like a scoreboard. Only what is acted on sits on cream paper. The calendar mascot, pixel course codes and icons are drawn in code with inline SVG.

Motion follows one rule: animate the figure that changed, only when it changed. Digits roll, verdicts swap with a short blur, a changed strip cell pops, and rows re-rank with a spring. Nothing replays on every visit, and *reduce motion* is respected. The full reasoning is in the [case study](docs/case-study.md).

</details>

<details>
<summary><strong>One app, three widths</strong></summary>

<br />

The phone layout is the baseline, and the wider layouts do not change it.

| Width | Layout |
| --- | --- |
| under 768px | Bottom dock and a single column for daily check-ins. |
| 768px and up | Navigation moves to the top of the screen. |
| 1024px and up | The check-in sits beside the semester list. A subject's scoreboard and planner stay in view beside its history. |

Two details depend on the *pointer* rather than the width, because that is what they are actually about:

- Text selection and tap highlights are suppressed only for touch, so a desktop can select and copy normally.
- The modal is a draggable bottom drawer on touch but a centred dialog with a mouse. A panel sliding up from the bottom edge of a wide display is a phone gesture with nothing to perform it.

Content stops widening well before the viewport does. A data row stretched across 1600px is unreadable, so the reading column caps out and centres.

</details>

<details>
<summary><strong>How syncing works</strong></summary>

<br />

Every write updates the screen, is queued, and goes to the server, in that order. The queue entry is written *before* the request leaves and removed only once the server confirms. So a request killed in flight, such as closing the app the instant after marking a class, still leaves a record of the intent. Anything left in the queue is replayed on reconnect, on resume, and at the start of the next load.

Both the data and the queue are written to storage synchronously as part of the change, not in an effect. The process can be frozen or killed before an effect runs, and that is exactly the moment when saving matters.

The queue holds *references*, not snapshots. A flush sends whatever the record looks like at that moment, so ten quick edits collapse into one request and a stale queue can never resurrect an old value. Unsent work is always replayed before a fetch. Anything still queued afterwards is laid back over the server's answer, so a refresh can never overwrite something that has not been sent yet.

Attendance rows are keyed on `(subject, date, session)`. Ids come from the database, and the local id is reconciled with the server's on the first successful write. That is what makes deleting a freshly created record reliable.

Access tokens expire while an installed app sits closed. The session is refreshed before any query on launch and on resume. When the server rejects a token as expired, the app refreshes it and retries once instead of reporting an error, because this failure is routine. The refresh is forced whenever the server says so, because the device's own clock may be slow enough to think the token is still valid.

The opposite also happens. PostgREST refuses a token whose issue time is ahead of the database's clock ("JWT issued at future"), and this usually happens right after a sign-in or refresh. Refreshing cannot help, because the new token would be newer still. Instead, those requests wait a few seconds and try again. Anything still refused stays queued and is retried in the background. A newly signed-in device with nothing cached stays on its loading screen until this clears. Otherwise it would show an empty account and send a returning user into setup.

</details>

<details>
<summary><strong>Privacy, in detail</strong></summary>

<br />

Every row is scoped to its owner by Row Level Security, and a database trigger rejects any attendance record filed against a subject you do not own. Presently keeps a local copy for offline use and clears it when you sign out, so the next person to open the app on a shared device sees nothing.

</details>

<br />

<div align="center">

Made for a little more certainty in a busy week.

**[Open Presently](https://presently-beta.vercel.app)**

</div>
