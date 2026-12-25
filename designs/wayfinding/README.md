# Wayfinding

The signs of a big terminal and nothing else: black on yellow, one heavy typeface, an arrow, a pictogram, a letter and a number. A tall sign on the left lists where a visitor can go; the rest of the screen is the gate they are standing at. Full brief: [148-wayfinding](../../briefs/148-wayfinding.md).

## What a visitor does

- **Sweeps the sign.** Each line the pointer passes throws its gate up at once, and the page returns to where it was when the pointer leaves.
- **Clicks a line** to stay at that gate. The arrows are then set again from there. The browser's Back button goes back to the gate before.
- **Opens a second column** by pointing at a zone with several gates. It lists each gate with its reading time, and covers only the big letters of the gate behind it, never its text.
- **Walks.** The gates are one stack in one page, so scrolling works as anywhere. The big arrow in each gate leads to the next one.

With a keyboard, Tab along the sign previews as the pointer does, Enter stays, Escape returns. On a touch screen a tap goes there, and a sideways swipe moves one gate on or back. With scripts off the lines are plain links and every gate is on the page.

## Which way the arrows point

An arrow is worked out from the visitor's place in the stack, not chosen for looks.

| Arrow | Meaning |
| :--- | :--- |
| across, in reading direction | the next one |
| slanting down, then straight down | two or three on, then further |
| across, against reading direction | the one before |
| slanting up, then straight up | two or three back, then further |
| ring with a dot | you are here |
| slanting up, on a link | leaves this website |

Screen readers hear "ahead", "back" or "you are here".

## What it shows

| Gate | Comes from | Left out when |
| :--- | :--- | :--- |
| A, black on yellow | `basics.name`, the first sentence of `summary`, `label` and `location`, the rest of `summary`, then `extras.why`, `how`, `outside` (or `interests`) and `next` | never |
| B, blue | `work`, a gate each, newest first | there are no jobs |
| C, green | `projects`, a gate each, then `extras.sideProject` | both are empty |
| D, orange-red | `skills`, one gate, a pictogram for each group | there are none |
| E, black on white | `education`, a gate each | there is none |
| Information point, white on black | `basics.email`, `url`, `profiles` | all are empty |

A letter belongs to its section for good, so a missing section skips its letter. A zone with one gate has no number. A line of the sign stands for nine gates at most, so fifteen jobs take two lines. The numbers only count entries. `basics.image` is not used.

**The sign between a project and its job.** A résumé does not link the two. A sign is hung when one names the other, or when the years of the project fit inside one job and no other; the second kind says "in the same years" and claims no more. Otherwise there is none. The `projectJobs` setting decides it by hand.

**Reading times** are counted from the words of the gate at 220 a minute, in halves of a minute.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which zones exist. Their order and letters are fixed, and gate A always stays. |
| `headings` | `{ "experience": "..." }` | The bold line of a zone, in your own words or language. |
| `secondLines` | `{ "experience": "..." }` | The lighter line under it, for example the same word in another language. Ignored where a line stands for a range of gates. |
| `projectJobs` | `{ "Project name": "Employer" }` or `false` for none | Which job a project's sign points to. |
| `pictograms` | `{ "Skill group": "pencil" }` | `tool`, `pencil`, `square`, `people`, `screen`, `bars`, `lens`, `speech` or `gear`. Without it the group's name decides, and no two groups share one until all nine are used. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` follows the script of the name. Right to left puts the sign on the right and mirrors the arrows. |
| `colors` | `sign`, `experience`, `projects`, `skills`, `education`, `contact` as `#rgb` or `#rrggbb` | Zone colours. Lettering turns black or white, whichever reads better. A `sign` colour too dark for black lettering is ignored. |

Fonts: Overpass and Overpass Mono (SIL Open Font License), loaded at build time and served from your own site. Every arrow and pictogram is drawn in `Glyphs.jsx`.

## Widths

- **Desktop (1280px):** the sign is 300px wide. Letter, pictogram and arrow stand in a column of the same width in each gate, and the second column opens over them.
- **Tablet (820px):** the sign is 280px wide and the zone you are in lists its gates inside it. Letter, pictogram and arrow lie across the top of each gate.
- **Phone (390px):** the sign is a 56px bar that drops open. Gates are numbered tiles under their zone.

## Not done yet

- The design's own small words ("gates", "min", "Click to stay") are English in every language; only the headings can be changed.
- Scripts that Overpass does not cover (Arabic, Hebrew, Chinese and others) use a heavy sans from the visitor's own device.
- On a phone the numbered tiles leave out the title and reading time of a gate; screen readers still hear them, and both stand at the gate.
- The white on zone green measures 4.4 to 1, which is enough only for large letters, so on green everything set small stands on a white, yellow or black plate.
