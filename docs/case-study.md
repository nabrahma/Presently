# Presently: answering "can I skip today?"

A case study in designing an attendance tracker around the one question students actually ask.

| | |
| --- | --- |
| **Role** | Product design, UX, front-end engineering (solo) |
| **Timeline** | July to December 2026, five design iterations |
| **Platform** | Installable web app (PWA), phone first, desktop second |
| **Built with** | React, TypeScript, Tailwind CSS, Motion, Supabase |
| **Live** | [presently-beta.vercel.app](https://presently-beta.vercel.app) (tap *Explore sample data*) |

<p align="center">
  <img src="case-study/motion.gif" width="300" alt="Marking a class: the choice lights up in dots, the figures roll and the routes update. Then a subject opens and the what-if slider spends skips." />
</p>

---

## The problem

Indian colleges bar students from exams below an attendance line, usually 75%, sometimes 80%, and they apply it **to each subject separately**. Every student keeps a running calculation in their head: *if I skip this lecture, am I still safe?*

The arithmetic is not hard, but it is the wrong kind of arithmetic to do at 8am. It needs three numbers nobody has to hand:

1. **Where am I now?** Present over counted classes, for this one subject.
2. **How many classes are left?** The timetable, the remaining weeks, minus exam weeks and breaks.
3. **How many of those can I miss?** The previous two, solved against the target.

Students get the first from a portal that updates late, guess the second, and never compute the third. So they either over-attend out of anxiety or under-attend and find out in week fourteen.

**The design goal:** answer all three, for every subject, in the time it takes to unlock a phone.

---

## Five versions, one lesson each

<table>
<tr>
<td align="center" width="20%"><img src="case-study/v1-instrument-panel.png" width="140" alt="Version 1: an overall percentage of 78.4 and 'can miss 5 classes'." /><br /><b>v1 · Instrument panel</b></td>
<td align="center" width="20%"><img src="case-study/v2-black-and-paper.png" width="140" alt="Version 2: a large date as the title, with stats beneath." /><br /><b>v2 · Black and paper</b></td>
<td align="center" width="20%"><img src="case-study/v3-pixel.png" width="140" alt="Version 3: pixel-art headings and four brightly coloured cards." /><br /><b>v3 · Pixel</b></td>
<td align="center" width="20%"><img src="case-study/v4-scoreboard.png" width="140" alt="Version 4: 'Can I skip today?' answered with one figure, in a stack of plain cards." /><br /><b>v4 · Scoreboard</b></td>
<td align="center" width="20%"><img src="screenshots/today.png" width="140" alt="Version 5: 'Can I skip today?' lit on an LED panel, subjects as routes on a transit map." /><br /><b>v5 · Transit map</b></td>
</tr>
</table>

**v1: the pooled number lied.** The first dashboard led with *Overall 78.4%* and *Can miss 5 classes*. Both were true in aggregate and dangerous in practice: one subject was below its own line while the dashboard said all was well, and the five "spare" classes were three in one subject and two in another, spendable in neither. **Lesson: the unit of truth is the subject. Never pool, never sum margins.**

**v2: style without hierarchy.** A stronger visual language (black canvas, white working sheets, rotating stamps), but the largest thing on screen was the date, which the phone's status bar already shows. **Lesson: the hero slot belongs to the answer.**

**v3: personality, inverted priorities.** A pixel-art identity with a mascot gave the product a voice students remembered. But every heading shouted in the pixel face in capitals, four bright cards competed with equal weight, and colour labelled *which card* rather than *what state*. The answer to "can I skip?" was 12px green text inside a row. **Lesson: personality is a budget. Spend it in one place.**

**v4: the right hierarchy, a generic surface.** The question led and the answer was one figure, and this is where the app learned to count the classes that are left. But the screens were a stack of similar grey cards, the desktop left half the window empty, and every page scrolled. **Lesson: the right answer still needs a memorable shape, and on a large screen, all of it at once.**

**v5: a transit map, lit in pixels.** Every subject became a line on a map; every screen fits the window on a desktop; and pixel art returned in its proper role, as the mark of what is chosen and what was kept.

---

## The answer, first

<p align="center">
  <img src="screenshots/today.png" width="270" alt="Today: 'Can I skip today?' answered 1 of 1 on an LED panel, with the check-in below." />
  &nbsp;
  <img src="screenshots/today-checked.png" width="270" alt="After marking: 'All checked in', and the subject's figures have moved." />
</p>

The screen's title is the question students open the app with: **Can I skip today?** The first thing under it is the answer, lit on a dot-matrix panel: how many of today's classes can be missed, out of how many. The sentence beside it names the subjects that cannot be missed, and why.

Every class in the check-in then shows **the consequence of skipping it** before the decision is made:

> Discrete Mathematics · *miss it and you drop to 58.8%*
> Data Structures · *can skip 9 of 28 left*

A percentage describes the past. A consequence describes the decision in front of you. **Coming up** asks the same question about the next few class days, which is when a trip or a fest actually gets planned.

---

## Counting the classes that are left

v1 to v3 only knew the past, so their margin was the conservative one: how many classes can be missed *if no more classes ever happen*. That is always true, but it badly understates the room a student has in week three, and it cannot say "you need every class left" in week fourteen.

The fix needed one new input: **the semester's dates and breaks**. With the timetable, they give the exact number of classes still to come, and the forecast becomes:

```
final = (present + left − skips) / (counted + left)

skips ≤ (100 × (present + left) − target × (counted + left)) / 100
```

It is solved in whole numbers, so being exactly on target is never rounded into an off-by-one. That matters when the answer is "one more". The same formula yields three honest states the earlier versions could not express:

| State | Example from the demo | What the student sees |
| --- | --- | --- |
| Room to spare | DSA, 18 of 21 attended, 28 left | *Safe to skip* · can skip 9, must attend 19 |
| No room at all | MA201, 10 of 16, 18 left, target 80% | *Don't skip* · attend all 18 and finish at 82.4% |
| Out of reach | Too few classes left to recover | *Out of reach* · every class still lifts the final figure |

The third state replaced the old "attend the next 14 in a row" advice in exactly the cases where only 10 classes remained: advice that was impossible to follow.

---

## Every subject is a line on a map

<p align="center">
  <img src="screenshots/desktop-subjects.png" width="860" alt="Subjects on a desktop: three folders in pink, blue and green, each with its verdict, percentage, next class, recent marks and route." />
</p>

Each subject gets a route colour and a round bullet, like a subway line, and its semester becomes a **route**: solid in its colour behind today's station, with a coral stop at every missed class, then the classes still needed, then, dashed in lime, the ones that can be skipped. The proportions are the counts, so "how far through, how much room" reads off the shape before any number does. Two Road-sign circles beside it repeat the verdict: how many classes can still go, and an arrow for which way it is heading.

Colour now has two jobs that never overlap. A subject's colour is its **identity**: its bullet, its line, its folder. **State** is said separately, in lime, amber and coral, always with words or a glyph beside it. Where a route runs across a subject-coloured folder it sits on a black inset, so its state colours mean the same on every folder.

<p align="center">
  <img src="screenshots/desktop-subject.png" width="860" alt="A subject on a desktop: the folder with its index card and route, the what-if planner, and the full history." />
</p>

A subject opens as a folder holding an index card, with tabs on its edge for every other subject. Beside it, the **what-if planner** answers the follow-up question students actually plan around: *if I spend some skips, where do I finish?* Dragging the slider spends classes off the end of the route in real time; past the margin, classes that were needed turn coral and the result says by how much the plan overshoots. Underneath is a native range input, so keyboards, screen readers and switch access work without custom handling.

---

## Every kept day grows a flower

<p align="center">
  <img src="screenshots/desktop-calendar.png" width="860" alt="The calendar on a desktop: pixel flowers on kept days, coral crosses on missed days, and today's classes open beside the month." />
</p>

Attendance is a streak of small, dull decisions. The calendar rewards them: a day with every class kept grows a small flower of soft pixels, different for every date and the same on every visit; a missed class leaves a coral cross; a day off, a violet moon. On Today, the **semester garden** shows every day of the term at once, the kept ones in bloom and the days still to come as dots, so the state of a semester is visible as a picture before it is read as a number.

---

## Visual system

| Token | Hex | Means |
| --- | --- | --- |
| Lime | `#c6f135` | Attended · safe to skip · within the margin · selected |
| Amber | `#ffcb2e` | The last skip |
| Coral | `#ff5a3d` | Missed · don't skip · past the margin |
| Violet | `#b9a7ff` | Off days, information |
| Night / paper | `#000000` / `#f3efe6` | The canvas / the index card, for what is acted on |

Subjects draw from a separate set of twelve route colours, bright enough to carry black labels.

**One family, three voices.** Archivo's width axis does the work of a type system: condensed and heavy for figures and display titles, normal width for headings and text. JetBrains Mono sets the small labels, like the stamp on an index card. Headings follow transit signage: a white line, then a grey one (*Can I skip* / *today?*).

**Pixels mean "chosen" or "kept".** In v3 pixel art was the voice of every screen; in v5 it has one job. A selected option lights up as a grid of dots that grow until they merge into a solid, and its label switches to the pixel face. A kept day grows a pixel flower. The one figure a screen is about is lit on a dot-matrix panel. Everything else is clean type.

**Printed surfaces, sparingly.** A few cards carry halftone dot pools and film grain, like a poster under a loupe: the answer panel, the subject folders, the planner, the sign-in poster. Each pool sits behind no text.

**All of it at once on a desktop.** Every screen fits a 1440 × 900 window: the check-in beside the semester, a folder beside its planner and history, the month beside the chosen day. Long lists scroll inside their own panels; nothing waits below the fold.

---

## Motion

Motion was designed against one rule: **animate the figure that changed, and only when it changed.** Today is opened several times a day, and anything that plays on every visit becomes a wait.

| Moment | Motion | Why |
| --- | --- | --- |
| Choosing a status | The fill lights up as dots that grow and merge (340 ms, 6 steps); the label turns to pixels | Selection is the one place the interface speaks in pixels |
| Marking a class | Digits roll to their new value (spring, no bounce, 550 ms) | The number being read is the one that moved |
| Verdict changes | Words swap with a 3 px blur and a 6 px rise (220 ms ease-out); the arrow turns | A state change seen without anything travelling far |
| A day is kept | Its flower grows from the ground up in three steps | Reward at the moment of the action, once |
| Rows re-rank | Layout spring (450 ms, no bounce) | A subject moving up the "worst first" list is information |
| Routes | Draw from first class to last, then today's station lands, once per session | The shape is the message; it draws once |
| Posters | A slow halftone drift; the LED figure cycles every 2.6 s | Ambient, on screens with no task in progress |

State changes stay under 350 ms with a strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`), and springs have zero bounce. With *reduce motion* on, the movement goes and values change in place. Every action is still confirmed by changed words, colours and figures, never by motion alone.

---

## Edge cases are part of the design

- **The semester ended.** This was a real bug: the app kept expecting classes every weekday through the vacation. Today now says *Semester over* and offers to add the next one, with the institute's published calendar as a one-tap preset.
- **Breaks and exam weeks** are subtracted from the classes left, and Today names the break instead of showing an empty list.
- **No semester dates yet.** The app falls back to the conservative margin and says so, with one prompt explaining what dates unlock.
- **An empty account.** Today becomes a three-step *Get started* list, and the semester panel shows two faded example routes, so the space explains itself instead of sitting blank.
- **A 100% target** can never be recovered after an absence, and the maths says so rather than promising a comeback.
- **Cancelled classes and holidays** never count, so they never appear on a route.

---

## Accessibility

- Every figure that rolls or is lit in dots has the plain number in the accessibility tree; the decoration is hidden from it.
- Verdicts are words and glyphs, not just colours. A route announces a sentence: *"27 left: attend at least 18, 9 can be missed."*
- The what-if slider is a native range input with a spoken value: *"12 of 28 classes skipped, finishing at 69.4%."* Setup's choices are radio groups.
- Touch targets are 44 px or more. Inputs are 16 px so iOS never zooms. Focus is always visible.
- *Reduce motion* is honoured in both the CSS and the animation library, and no state is ever shown by motion alone.

---

## What I would measure next

This version has not been tested with students at scale, so I'm stating no outcomes. The questions I would put to it:

1. **Time to answer.** From app open to knowing whether a class can be skipped. Target: under three seconds, with no scrolling.
2. **Prediction accuracy.** How far the semester-end forecast sits from the real final figure, and how much unannounced cancellations move it.
3. **Behaviour change.** Whether students with a visible margin skip *more evenly* across the semester instead of clustering absences early and panicking late.
4. **Comprehension of the strip.** Whether first-time users read "dashed = free to miss" without the legend.

---

## What I learned

- **Find the question before the metric.** Every version had correct numbers. Only the last one led with the question the numbers exist to answer.
- **Aggregates hide the cases that matter.** The pooled percentage was the most reassuring number in v1, and the least useful.
- **A forecast needs one more input than a report.** Asking for semester dates felt like friction until it turned "spare right now" into "9 of the 28 left".
- **Give an accent one job.** Pixels were noise when they were everywhere and became the clearest signal on screen once they meant only "chosen" or "kept".
- **Restraint makes personality legible.** The pixel face became memorable once it was only allowed to do one thing.
