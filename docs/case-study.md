# Presently: answering "can I skip today?"

A case study in designing an attendance tracker around the one question students actually ask.

| | |
| --- | --- |
| **Role** | Product design, UX, front-end engineering (solo) |
| **Timeline** | July to December 2026, four design iterations |
| **Platform** | Installable web app (PWA), phone first, desktop second |
| **Built with** | React, TypeScript, Tailwind CSS, Motion, Supabase |
| **Live** | [presently-beta.vercel.app](https://presently-beta.vercel.app) (tap *Explore sample data*) |

<p align="center">
  <img src="case-study/motion.gif" width="300" alt="Marking a class absent: the answer, the verdict and the semester strip update together. Then a subject opens and the what-if slider spends skips." />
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

## Four versions, one lesson each

<table>
<tr>
<td align="center" width="25%"><img src="case-study/v1-instrument-panel.png" width="170" alt="Version 1: an overall percentage of 78.4 and 'can miss 5 classes'." /><br /><b>v1 · Instrument panel</b></td>
<td align="center" width="25%"><img src="case-study/v2-black-and-paper.png" width="170" alt="Version 2: a large date as the title, with stats beneath." /><br /><b>v2 · Black and paper</b></td>
<td align="center" width="25%"><img src="case-study/v3-pixel.png" width="170" alt="Version 3: pixel-art headings and four brightly coloured cards." /><br /><b>v3 · Pixel</b></td>
<td align="center" width="25%"><img src="screenshots/today.png" width="170" alt="Version 4: 'Can I skip today?' answered with one figure." /><br /><b>v4 · Scoreboard</b></td>
</tr>
</table>

**v1: the pooled number lied.** The first dashboard led with *Overall 78.4%* and *Can miss 5 classes*. Both were true in aggregate and dangerous in practice: one subject was below its own line while the dashboard said all was well, and the five "spare" classes were three in one subject and two in another, spendable in neither. **Lesson: the unit of truth is the subject. Never pool, never sum margins.**

**v2: style without hierarchy.** A stronger visual language (black canvas, white working sheets, rotating stamps), but the largest thing on screen was the date, which the phone's status bar already shows. **Lesson: the hero slot belongs to the answer.**

**v3: personality, inverted priorities.** A pixel-art identity with a mascot gave the product a voice students remembered. But every heading shouted in the pixel face in capitals, four bright cards competed with equal weight, and colour labelled *which card* rather than *what state*. The answer to "can I skip?" was 12px green text inside a row. **Lesson: personality is a budget. Spend it in one place.**

**v4: answer first.** This version keeps v3's identity and rebuilds the hierarchy around the question.

---

## The answer, first

<p align="center">
  <img src="screenshots/today.png" width="270" alt="Today: 'Can I skip today?' with the answer 1 of 1, safe to skip. Below, the check-in and the semester list, worst first." />
  &nbsp;
  <img src="screenshots/today-checked.png" width="270" alt="After marking: 'All checked in', and the subject's figures have moved." />
</p>

The screen's title is the question students open the app with: **Can I skip today?** The first thing under it is the answer, as one figure: how many of today's classes can be missed, out of how many. The sentence beside it names the subjects that cannot be missed, and why.

Every class in the check-in then shows **the consequence of skipping it** before the decision is made:

> Discrete Mathematics · *miss it and you drop to 58.8%*
> Data Structures · *can skip 9 of 28 left*

A percentage describes the past. A consequence describes the decision in front of you.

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

## One picture of the whole semester

<p align="center">
  <img src="screenshots/subject.png" width="270" alt="Discrete Mathematics: 62.5% now, 18 classes left, 0 can be skipped, 18 must be attended, and the semester strip." />
  &nbsp;
  <img src="screenshots/what-if.png" width="270" alt="The what-if planner at 12 skips: the final figure drops to 69.4%, three skips too many, and those classes turn coral on the strip." />
</p>

The **semester strip** draws every class of the semester as one cell. Solid lime and coral cells are the classes that happened. Light cells are the ones still needed. Dashed cells are the ones free to miss. "How many are left, how many can I miss, where am I now" reads off the shape before any number does, and the three figures above it only confirm it.

The **what-if planner** answers the follow-up question students actually plan around: *a fest next week, a trip home, exams in another subject. If I spend some skips, where do I finish?* Dragging the slider spends classes from the strip in real time. Past the margin, cells that were needed turn coral and the result says by how much the plan overshoots. Underneath is a native range input, so keyboards, screen readers and switch access work without custom handling.

---

## Visual system

**Colour carries meaning, never identity.** One fixed mapping is used everywhere: a chip, a strip cell, a figure, a slider track.

| Token | Hex | Means |
| --- | --- | --- |
| Lime | `#abfb58` | Attended · safe to skip · within the margin |
| Amber | `#f6b43f` | The last skip |
| Coral | `#ff785e` | Missed · don't skip · past the margin |
| Violet | `#afa1ff` | Off days, information, the brand's second voice |
| Night / paper | `#0c0c0d` / `#faf8eb` | The canvas / the one surface that is acted on |

Colour is never the only signal. Every verdict also has its own glyph and words, and every strip has a spoken summary.

**Type does two jobs, with two faces.** Plus Jakarta Sans speaks: headings in sentence case, every label, every sentence. Jersey 10, the pixel face, is reserved for **figures**, where it reads like a scoreboard. In v3 it set every heading in capitals and drowned out the numbers it was meant to frame. Restricted to digits, it became the most recognisable thing on screen.

**Paper is for acting.** On Today, only the check-in sits on a cream sheet, because it is the only thing on the screen a student does anything to. Everything that is read sits on the night canvas.

**Personality, budgeted.** The pixel mascot appears in one place per screen and never near a decision. The stepped pixel corners are the system's only radius.

---

## Motion

Motion was designed against one rule: **animate the figure that changed, and only when it changed.** Today is opened several times a day, and anything that plays on every visit becomes a wait.

| Moment | Motion | Why |
| --- | --- | --- |
| Marking a class | Digits roll to their new value (spring, no bounce, 550 ms) | The number being read is the one that moved; a roll shows direction and size of change |
| Verdict changes | Words swap with a 3 px blur and a 6 px rise (220 ms ease-out) | A state change seen without anything travelling far |
| A strip cell changes | That cell alone pops (320 ms) | Only new or changed cells animate; others never restart |
| Rows re-rank | Layout spring (450 ms, no bounce) | A subject moving up the "worst first" list is information |
| Today's answer | Rolls up from zero on the **first** open of a session only | One piece of theatre, not a daily wait |
| Subject screen | The strip fills in cell by cell (9 ms stagger) | The screen is about this picture; it draws once |
| Presses | Hard-shadow keycaps sink 2 px | Tactile, in keeping with the pixel identity |

Durations stay under 300 ms for state changes and use a strong ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`). Springs have zero bounce. With *reduce motion* on, the movement goes and values change in place. Every action is still confirmed by changed words, colours and figures, never by motion alone.

---

## Edge cases are part of the design

- **The semester ended.** This was a real bug: the app kept expecting classes every weekday through the vacation. Today now says *Semester over* and offers to add the next one, with the institute's published calendar as a one-tap preset.
- **Breaks and exam weeks** are subtracted from the classes left, and Today names the break instead of showing an empty list.
- **No semester dates yet.** The app falls back to the conservative margin and says so, with one prompt explaining what dates unlock.
- **A 100% target** can never be recovered after an absence, and the maths says so rather than promising a comeback.
- **Cancelled classes and holidays** never count, so they never appear on the strip.

---

## Accessibility

- Every figure that rolls has the plain number in the accessibility tree; the rolling digits are hidden from it.
- Verdicts are words and glyphs, not just colours. The strip announces a sentence: *"27 left: attend at least 18, 9 can be missed."*
- The what-if slider is a native range input with a spoken value: *"12 of 28 classes skipped, finishing at 69.4%."*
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
- **Restraint makes personality legible.** The pixel face became memorable once it was only allowed to do one thing.
