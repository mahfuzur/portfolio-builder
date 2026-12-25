# Murmuration

Dusk over a reed bed, and a flock of small birds that now and then tightens into a word. The visitor chooses, again and again, which of two landmarks it flies to next. Full brief: [107-murmuration](../../briefs/107-murmuration.md).

## What a visitor does

- **Reads the sky.** The birds spell the name, hold it, loosen, drift between the two landmarks, and gather again every so often. Everything a word says is also written on the horizon, with the details on the water below.
- **Chooses.** The stand of trees goes deeper into the same thing, the punt on the water goes on to the next one. The flock leans towards a landmark that is pointed at, wheels that way when it is chosen, and the water ebbs and rises again with the next words.
- **Goes back.** Each formation leaves a bird mark at the top. A mark leads back to it.
- **Holds them still.** The button at the top right stops all movement with the birds in formation.

From the keyboard, the left and right arrows choose the landmark on that side, Backspace steps back, and Tab reaches the marks, the landmarks and the links.

## The way through

The water moves through time: the jobs newest first, the earlier years, education, contact, and back to the start. The trees leave that line, and the water always leads back to it.

| Formation | Birds spell | Comes from | The trees lead to | Left out when |
| :--- | :--- | :--- | :--- | :--- |
| The person | the name | `basics.name`, `label`, `summary`, `location`, `extras.why` | skills | never |
| A job | the role, in two words at most | `work` | its projects, then the projects of no job, then skills | there are no jobs |
| Earlier years | "Earlier years" | the jobs after the eighth, as a list | the projects of those years | there are nine jobs or fewer |
| A project | its short name | `projects` | the next project, then skills | there are no projects |
| Skills | a ring, with the names set round it | `skills`, `extras.how` | away from work | both are empty |
| Away from work | "Outside" | `extras.outside`, `interests`, `extras.sideProject`, `extras.next` | contact | all are empty |
| Education | the kind of degree, low over the reeds | `education` | skills | it is empty |
| Contact | nothing: they settle in the reeds | `basics.email`, `url`, `profiles` | the latest work | there is no address of any kind |

- A project goes with the job whose dates it shares most. One without dates, or outside every job, is offered at each job that has none of its own. `madeAt` puts a project with a job by name. Projects after the sixth in a row are listed together.
- Birds spell at most twelve letters a line and two lines. A longer name becomes its first word, or its initials. A longer role becomes its first and last word, or what stands before "of", "and" or a comma. The whole text is always written on the horizon.
- The letter shapes come from the font that shows the text, so any script works. A name in a right-to-left script mirrors the page.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `outside`, `contact` | Which formations exist. Leave one out and no landmark leads there. The order is fixed. |
| `birds` | a number, 300 to 6000 | The size of the flock on a laptop screen. A phone flies half as many, a very wide screen up to a third more. |
| `hold` | seconds, 1 to 60 | How long a word is held once it has formed. The first one, the name, is held nearly twice as long. |
| `madeAt` | `{ "Project name": "Employer" }` | Which job a project belongs to, when the dates do not tell. |
| `colors.lowSky`, `highSky`, `ink`, `haze`, `reed`, `water` | hex colours of 3 or 6 digits | The sky at the horizon and overhead; near birds, silhouettes and text; far birds; reeds, labels and link lines; the water and the text on dark. |

Fonts: Fraunces and Figtree (SIL Open Font License), loaded at build time and served from your own site. Letters they lack, such as Arabic, Greek or Chinese, use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the trees stand tall on the left and the words on the horizon keep to the gap between them and the punt. The text is in two columns on the water, with reeds in the corners.
- **Tablet (820px):** the marsh lies lower than the words, the sky is taller, and the text stays in two columns.
- **Phone (390px):** the water takes up to half the screen. The bank and the punt sit side by side above it as two buttons 52px high, with the reeds behind them.

A text too long for the water scrolls inside it.

## How it runs

`flock.js` is the flock: a neighbour grid, the three rules, and the pull towards a shape. `shapes.js` turns letters into places for birds, `scenery.js` paints the marsh once per size, `model.js` lays out the formations and the ways between them, and `spell.js` shortens names.

The flock ran at 60 frames a second in headless Chrome, at about 2 ms of work a frame on a laptop screen, and at 60 at phone size with the processor slowed four times. It stops when the page is hidden or out of view, and lets a fifth of the birds go when a frame costs more than 10 ms. With reduced motion it is drawn in formation and changes without flying. Without scripts, or if they fail to load, the page is a plain outline of every formation.

## Not done yet

- A phone flies 1,200 birds, not the brief's 900: with 900 the thin letters of two-line words were hard to read.
- The sky keeps the brief's two colours but passes through a dusty rose between them, because a straight blend turns grey-brown.
- The brief's table has no place for life outside work, a side project or what comes next. They have a formation of their own behind the skills.
- The labels ("Before that", "What I made there") are in English whatever the résumé's language.
