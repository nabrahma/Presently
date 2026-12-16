<div align="center">

<img src="public/icon-192.png" width="72" alt="" />

# Presently

### Know what you can miss.

Every subject. Every class left this semester.<br />
Exactly how many you can skip.

**[Try it now](https://presently-beta.vercel.app)** · **[Case study](docs/case-study.md)** · **[Run it yourself](#run-it-yourself)** · **[MIT licensed](LICENSE)**

<br />

<img src="docs/screenshots/desktop.png" width="960" alt="Presently on a desktop. 'Can I skip today?' answered on an LED panel, today's check-in, the next class days, every subject as a route to the end of the semester, and the semester garden." />

<br />
<br />

<img src="docs/screenshots/today.png" width="250" alt="Today on a phone: 'Can I skip today?', answered 1 of 1 on an LED panel." />
&nbsp;&nbsp;
<img src="docs/screenshots/subjects.png" width="250" alt="Subjects as folders in each subject's colour, with attendance, route, and classes left, skippable and needed." />
&nbsp;&nbsp;
<img src="docs/screenshots/subject.png" width="250" alt="Discrete Mathematics at 62.5%, with 18 classes left and none to spare." />

</div>

<br />

## The answer, before the question.

You already know the question. *If I skip this one, am I still safe?*

Presently answers it the moment you open it. One lit figure says how many of today's classes you can skip. One line says which ones you can't, and why. Next to every class is what skipping it would cost: *can skip 9 of 28 left*, or *miss it and you drop to 58.8%*.

<br />

## Three numbers. Every subject.

> **Where you stand.** 85.7%, 18 of 21 attended.
>
> **What's left.** 28 classes until the semester ends, breaks taken out.
>
> **What you can miss.** 9 of those 28, and you still finish at 75%.

Add your semester's dates once and Presently counts every class still on your timetable. Each subject is judged on its own, the way your college judges it. No averages. No guesswork.

<br />

## Every subject is a line on a map.

<div align="center">
<img src="docs/screenshots/desktop-subjects.png" width="960" alt="Subjects on a desktop: three folders in pink, blue and green, each with its verdict, attendance, next class, recent marks and route." />
</div>

<br />

Each subject gets its own route colour, like a subway line. Its route runs from the first class of the semester to the last. Solid behind you, with a coral stop for every class you missed. A white station for today. Then the classes you need, and, dashed in lime, the ones you can skip.

You can see how much room you have before you read a single number.

<br />

## Plan your skips.

<div align="center">
<img src="docs/screenshots/desktop-subject.png" width="960" alt="A subject on a desktop: its folder and route, the what-if planner, and the full history." />
</div>

<br />

A fest next week. A trip home. Exams in another subject. Drag the planner to the skips you have in mind and watch where the semester lands. Go past your margin and it tells you by exactly how many.

<br />

## Every kept day grows a flower.

<div align="center">
<img src="docs/screenshots/desktop-calendar.png" width="960" alt="The calendar on a desktop: a pixel flower on every day attended, a coral cross where a class was missed, and today open beside the month." />
</div>

<br />

Mark a day and it blooms into a small flower of pixels, a different one for every date. Miss a class and the day keeps a coral cross. Days off get a violet moon. Over a semester, your calendar becomes a garden, and you can see at a glance how it went.

Missed a day? Tap it and fill it in. The day opens right beside the month.

<br />

## Set up in a minute.

<div align="center">
<img src="docs/screenshots/desktop-onboarding.png" width="960" alt="Setup on a desktop: an LED poster showing the chosen target, the three steps, and a live preview of what the target means." />
</div>

<br />

Pick your branch and your target. Choose your semester. Add your subjects. As you choose a target, Presently shows you what it means: *at 75%, a subject that meets three times a week lets you miss 12 of its 48 classes.*

ABV-IIITM Gwalior's academic calendars are built in. One tap fills in the dates and every break.

<br />

## Honest maths.

- **Cancelled classes and holidays never count.** They were never a chance to attend.
- **Every subject stands alone.** No overall percentage hiding a subject that is falling behind, and skips never add up across subjects.
- **It tells you when it's too late.** If a target can no longer be reached, Presently says so, instead of asking for a comeback longer than the semester.
- **Exact to the class.** Whole numbers only, so being exactly on target is never rounded away.

<br />

## Made for the way you use it.

**Works offline.** Mark attendance in a basement lecture hall with no signal. It syncs the moment you're back online.

**Installs like an app.** Add it to your home screen and it opens full-screen, fast.

**Fits your screen.** On a desktop, every screen fits the window, with nothing hidden below the fold. On a phone, one hand is enough.

**Knows when term is on.** No classes in exam weeks, in the mid-semester break, or in the vacation after the last day.

**Your data is yours.** Export everything as CSV, anytime.

<br />

## Private by design.

Sign in with a magic link or a password. Every record is locked to your account in the database itself, with Postgres row-level security. Sign out on a shared computer and everything on that device goes with you.

No ads. No trackers. Nothing to sell.

<br />

## Free and open.

Presently is open source under the [MIT License](LICENSE). Read every line, run your own copy, or fork it for your college. Just keep the licence notice.

Found a bug or have an idea? [Open an issue](https://github.com/nabrahma/Presently/issues), or see [Contributing](#contributing).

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
| Type | Archivo (one variable family, condensed to wide), JetBrains Mono for labels, Jersey 10 as a pixel accent, all self-hosted |
| Motion | Motion for springs and layout; CSS for the LED fills, pixel growth and halftone drift |
| Sheets | Vaul, for drag-to-dismiss drawers |
| Icons | Lucide, plus pixel glyphs and the logo drawn in code |
| Auth and data | Supabase Auth, Postgres, Row Level Security |
| Offline and install | Workbox via vite-plugin-pwa |
| Hosting | Vercel |

```text
src/
  App.tsx              routes, access control, code splitting
  components/          shell, drawer, forms, routes, pixel art, LED figures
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

Black canvas, cream paper for what is acted on, and one rule for colour: a subject's colour is its identity, and state is said separately, lime for safe, amber for the last skip, coral for not safe, violet for time off, always with words or a glyph beside it.

Pixels are an accent with one job: they mark what is chosen and what was kept. A selected option lights up as dots merging into a solid and its label turns to the pixel face; a kept day grows a pixel flower; the answer to "can I skip today?" is lit on a dot-matrix panel. Halftone dot pools give a few cards a printed surface.

Motion follows one rule: animate the figure that changed, only when it changed. Digits roll, verdicts swap with a short blur, rows re-rank with a spring, routes draw themselves once per session. Nothing replays on every visit, and *reduce motion* is respected. The full reasoning is in the [case study](docs/case-study.md).

</details>

<details>
<summary><strong>One app, three widths</strong></summary>

<br />

The phone layout is the baseline, and the wider layouts do not change it.

| Width | Layout |
| --- | --- |
| under 768px | Bottom dock and a single column for daily check-ins. |
| 768px and up | Navigation moves to the top bar; subject folders go two-up. |
| 1024px and up | Every screen fits the window: the check-in beside the semester, a subject's folder beside its planner and history, the month beside the chosen day. |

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
