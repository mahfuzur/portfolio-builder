# Oscilloscope

A bench instrument in a putty-coloured steel case. A bright green dot crosses a glass screen, over and over, and leaves a glowing line; each part of a résumé is a signal on its own channel, and four knobs decide what is seen. Full brief: [163-oscilloscope](../../briefs/163-oscilloscope.md).

The instrument is drawn in code and invented for this design. It has no maker's name and copies no real front panel. The name on the case is the person's.

## What a visitor does

| Knob | What it does |
| :--- | :--- |
| Channel | Picks a part of the résumé. Only parts that hold something have a position |
| Time | How much of the trace fits across the screen, in five steps: from the whole of it to the one item under the cursor |
| Position | Moves the cursor from item to item. When Time is turned up, the screen follows the cursor |
| Detail | How much the readout says: title, a short text, everything |

Every knob is a slider. Tab to it and use the arrow keys, Home, End, Page Up and Page Down. Turning it by dragging, the mouse wheel over it, a press on it and a press on a word of its scale also work, and on tablet and phone each has a minus and a plus button. Keys `1` to `6` pick a channel from anywhere, and with nothing in focus the left and right arrows move the cursor. A press on the trace puts the cursor there.

The slide switch marked Sweep stops the beam and shows the whole trace evenly lit.

## What each trace is made from

Dates, order and counts, and nothing else. No height or width rates a job or a skill, nothing is random, and the screen shows no volts, no hertz and no other reading that could pass for a measurement of the person.

| Channel | Trace | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| About | The name in one line of light, above a sine with one wave for each note: who, why, how, away from work, next, side project | `basics.name`, `label`, `summary`, `location`; `extras` or `interests` | never; without a summary the note is the `label`, or the newest job |
| Experience | A plateau for each job, as wide as its years. The level is the number of jobs held at that moment, so it only rises where two overlap, and falls to the bottom where there was none. A short dip marks where one job follows straight on another | `work` | there are no jobs |
| ... its ripples | One equal ripple for each project dated in the job's years, in the middle of the time the two share, moved apart where two would touch. They grow as Time is turned | `projects`, or `belongs` in the settings | no project fits |
| Projects | A pulse at the start of each project, all equally high, then a slope that reaches the bottom when the project ended. Pulses that would touch stand as one, a step taller for each, with a list of its projects | `projects` | there are none |
| Skills | A comb of equal peaks, bracketed by group | `skills` | there are none |
| Education | A ramp that climbs one equal step for each course, while the course runs. A filled diamond stands where a course ended, an open one at a course without an end date | `education` | there is none |
| Contact | A flat line with a tick for each link. The readout lists them all | `basics.email`, `url`, `profiles` | all are empty |

**Dates.** A year without a month is placed in the middle of that year. A job without an end date runs to today. Entries without any date stand one after another, a step apart, in the order of the résumé: after the dated ones, over the words "no date", or alone, and then no years are printed.

**"Projects dated in these years"** says only that. A résumé does not say where a project was done; `belongs` lets you say it, and then the readout just says "Projects".

**"Named in"**, under a skill, lists jobs and projects whose own text or keywords contain that skill's name.

**The beam's letters** are capitals from A to Z, a few more Latin letters, and the usual accents. A name with any other letter is set in glowing type instead. The name as written is always on the case.

`basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which channels exist. Their order is fixed, and About is always there because it carries the name |
| `opening` | `true`, `false` | Whether a flat line jumps into the name when the page opens |
| `sweep` | `true`, `false` | Whether the beam runs from the start. The visitor can switch it either way |
| `belongs` | `{ "Project": "Employer" }` | Which job a project was done in, when the dates do not tell |
| `colors` | `case`, `screen`, `trace`, `grid`, `knob`, `legend` | Hex colours of 3 or 6 digits. Anything else is ignored. Keep `screen` dark and `case` light |

Fonts: Share Tech Mono, Saira Condensed and Noto Sans Mono (all SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the screen on the left, the four knobs in a column on the right with their positions written out.
- **Tablet (820px, upright):** a tall screen, and the knobs in a row beneath it, each with a small window that shows its position between a minus and a plus button.
- **Phone (390px):** the screen takes the top half and a little more, the knobs stand two by two below.

The page is one screen. In a very low window it grows a little and scrolls. A readout too long for its place scrolls inside the glass.

## Other states

- **Reduced motion:** the trace is whole and still. No opening, sweep, tail or shiver, and the Sweep switch is gone.
- **Hidden page, or a frame scrolled out of view:** the beam stops.
- **Screen readers:** the readout is plain text and announced when it changes, and every item on the channel is in a list. The canvas and the words round the trace are hidden from them.
- **Without scripts or canvas, and on paper:** the channels are written out in full as sections, each under its own still trace.

There is no sound.

## Not done yet

- The brief lets Time set a number of years. Here it has five steps from everything to one item, and the screen says how many years that is, so that its last position always fills the screen with one job, however long or short, and so that it also works for skills and other things without dates.
- The brief sets all panel legends in the colour `#c5432b`. On the putty case that is too faint for small letters, so the knob names are white on tabs of it.
- The design's own words are English.
