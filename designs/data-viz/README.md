# Data Viz

One chart holds the whole career, and it is the whole page. The name stands in the middle; three rings run clockwise round it as time. Point at any mark and the chart reshapes: that stretch of years opens to fill half the circle, the rest squeeze aside, and chords show what it is tied to. A panel beside it tells the story in words. Full brief: [085-data-viz](../../briefs/085-data-viz.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The middle | `basics.name`; the first sentence of `basics.summary`, or `basics.label` when that is long | never; the line when both are empty |
| Link marks under the name | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Solid arcs, inner ring | `work`: as long as the job lasted, the latest darkest | there are no jobs |
| Hatched arcs, inner ring | `education` | there is none |
| Dots, middle ring | `projects`: at the middle of their dates, with a line from start to end | there are none; the other rings widen |
| Coloured arcs, outer ring | `skills`: a lane for each area, in the years jobs and projects name it | there are none; the other rings widen |
| The panel at rest | `label`, `location`, `summary`, `extras.why`, `how`, `next`, `outside` (or `interests`), `sideProject`, contact, and the chart as a table | each part when it is empty |

`basics.image` is not used: the brief keeps the middle for words.

## What a visitor does

- **Points at an arc or a dot.** It opens over half a second. A job sends chords to the skill areas its text names and to the projects of its years; a skill area sends them back to every job and project that names it; a project is joined to its job.
- **Clicks to keep it open**, then reads, or follows a linked job, project or skill area from the panel. Escape, Close or a click on the bare sheet lets go. Without a click the chart comes to rest shortly after the pointer leaves.
- **Walks round it with the keyboard.** The chart is one Tab stop: left and right arrows go by date, up and down change ring, Enter keeps a mark open.
- **Taps**, on a touch screen. A tap takes the nearest mark within 24px, and two 44px buttons step through all of them by date.

## How it is measured

- Nothing is rated or estimated. Every length comes from a date.
- A date given only as a year is put at the middle of that year. A job with no end runs to the visitor's own date, marked "now".
- A project with a start and no end stands at its start, and is not said to be still going on.
- **Entries without dates** are never given one. They stand after the years, in a stretch marked "no dates given": hollow dots and dashed arcs.
- A job shorter than six degrees is drawn at six degrees, so it can be picked out. Jobs held at the same time share the thickness of the ring.
- **A résumé does not say which job used which skill, so the texts are read.** A job names a skill area when its position, summary or highlights contain the area's name or one of its keywords; a project, when its name, description, highlights or keywords do. Word endings are ignored. An area nobody names gets a dotted line with no years, and the panel says so. The `links` setting corrects this by hand.
- A project belongs to the job whose text names it, or else to the job it shares most time with.
- The width of a chord carries no meaning.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `jobs`, `projects`, `skills`, `education`, `contact` | What is shown. Remove one to hide it. The order is fixed. |
| `links` | an object: `{ "Skill area": ["Employer or project as written in its name"] }` | Ties an area to jobs and projects whose text does not mention it. |
| `colors.sheet`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page; the text, the jobs and the projects. |
| `colors.teal`, `colors.ochre`, `colors.brick`, `colors.slate` | a hex colour | Skill areas, in that order. Areas five to eight use them again, hatched; any beyond eight are merged as "Other". |

Fonts: Commissioner and Newsreader, with Noto Sans for other scripts (SIL Open Font License), loaded at build time and served from your own site.

## Three widths

- **Desktop (1280px):** chart left, 360px panel right, both the height of the window. The panel scrolls by itself when its text is long. Jobs too short for their label get one outside on a leader line.
- **Tablet (820px):** the chart across the top, kept in view, with the panel running under it in two columns.
- **Phone (390px):** the rings reach the edges of the screen and stay at the top. The links sit in a row beneath them, the sentence moves to the panel, and short jobs are named when opened. The skill areas are also listed in the panel, because eight lanes leave no room for their names.

When the name, label or summary is in a right-to-left script the chart and panel change places; time still runs clockwise.

## Departures from the brief

- Between the five-year lines, single years appear inside a stretch that has been opened.
- The names of the rings and skill areas are read across a gap at twelve o'clock, like the labels of an axis, and appear again on the arcs a chord reaches.
- On a phone a small job cannot itself be 44px wide. The nearest-mark tap and the two step buttons stand in for that.
- Ochre on the pale sheet is a light tone (about 2.2 to 1), so no text is ever set in it and every area is also named.

## Not done yet

- The page's own words ("Jobs", "Read clockwise from the top") are in English only.
- Word endings are trimmed the English way; in other languages a skill is found when it is written the same way, or through `links`.
- Chinese, Japanese and Korean use the faces on the visitor's own device.
