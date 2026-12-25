# Control Panel

A personal dashboard pointed at one working life: white panels on a grey-blue ground, and one bar of filters that all of them answer to. Full brief: [067-control-panel](../../briefs/067-control-panel.md).

## What it shows

| Panel | Comes from | Left out when |
| :--- | :--- | :--- |
| Greeting | `basics.name`, `basics.label`, `basics.location`, the first sentence of `basics.summary`, jobs with no end date | never |
| "More about me", inside it | the rest of `basics.summary`, `extras.why`, `extras.how` | all are empty |
| Experience | `work`: a bar per job on a year axis, and the chosen job's detail beneath | there are no jobs |
| Projects | `projects`: title, years and `keywords`; the row opens to the rest | there are no projects |
| Skills | `skills` and project `keywords`: a bar each | there are neither |
| Currently | `extras.next`, `extras.sideProject`, `extras.outside` (or `interests`), or the present job when those are empty | there is nothing to say |
| Education | `education` | there are no schools |
| Contact | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

When a panel is missing its neighbours widen, and its chip goes too. `basics.image` is not used: the badge carries initials.

## What a visitor does

- **Narrows the years** with the two handles in the bar, by dragging across the small columns above them, or by dragging across the axis of the timeline. A press on one year picks that year; a chosen stretch can be picked up and carried along.
- **Presses anything:** a job's bar sets the years to that job, a project's years do the same, and a skill's bar or a tag sets the skill. The same press again lets go.
- **Reads the answer everywhere at once.** Figures roll, bars resize, and "Currently" becomes "In 2018", with the roles and projects of that year, when the range ends in the past.
- **Turns a chart into a table** with the button in its header.

Within Kind and within Skill, two chips mean either one. Nothing chosen means everything.

## How the figures are made

- Every figure is a count of entries in the résumé. There are no scores.
- **A skill is counted once for each job or project that names it.** A résumé does not link skills to jobs, so the design reads the texts: position, summary and highlights of a job (not the employer's name), and name, description, highlights and keywords of a project. Words are compared without their endings, so "drawing" is named by "drawings". A phrase must appear whole; "Grading and drainage" is named by either half. Names of three letters or fewer must match capitals too. A skill group is named when its own name or any skill in it is.
- Skills that no entry names are listed under "Also has", without a bar. When the reading is wrong, use the `cites` setting.
- An entry with no dates shows while the range is fully open and in no narrower period, and the panel says so.
- A job, project or school with a start and no end is taken as still going on. Its bar runs to the visitor's own date once the script is running.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `status` | `"auto"`, `"open"`, `"closed"`, `"none"` | The line beside the dot. `auto` says "In a role now" when a job has no end date, and nothing otherwise. `open` says "Open to work". `closed` says "Not looking for work", with a hollow grey dot. `none` shows no line. |
| `sections` | any of `work`, `projects`, `skills`, `currently`, `education`, `contact` | Which panels are shown. Remove one to hide it. The order on the page is fixed. |
| `cites` | an object: `{ "CAD": ["Employer or project as written in its name"] }` | Adds jobs and projects to a skill's count, for work whose text does not mention it. |
| `colors.ground`, `colors.panel`, `colors.ink`, `colors.muted` | a hex colour, `#rgb` or `#rrggbb` | The page, the panels, the text, and labels and axes. |
| `colors.blue` | a hex colour | Bars, active filters and links. |
| `colors.green` | a hex colour | The status dot, and nothing else. |

Fonts: Overpass and Overpass Mono (SIL Open Font License), loaded at build time and served from your own site.

## Three widths

- **Desktop (1280px):** twelve columns: greeting and timeline, then projects, skills and a narrow stack, then contact. All filters are in the bar.
- **Tablet (820px):** the greeting lies across the page in two halves with the timeline under it, then the panels in pairs. The bar keeps the years and the kinds; skills are behind "Filters".
- **Phone (390px):** one column. Each job's name sits above its bar. The bar keeps the years, and every chip is in the sheet behind "Filters".

A name, label or summary in a right-to-left script mirrors the whole page, and time then runs from right to left.

## Departures from the brief

- The brief's green dot says whether the person is open to work. A résumé does not say, so by default it says what is known: that a job is still going on. Set `status` to say more.
- With four projects or fewer the rows start opened.
- The newest job's detail is shown from the start, without filtering anything.

## Not done yet

- Scripts that Overpass does not have (Arabic, Hebrew, Chinese and others) use the faces on the visitor's own device.
- Word endings are only trimmed the English way. In other languages a skill is counted when it is written the same way, or through `cites`.
- The page's own words (panel titles, messages) are in English only.
- Without scripts the filters are hidden and each chart is followed by its table. If scripts are allowed but never arrive, the tables appear after six seconds and the bar of filters stays, without working.
