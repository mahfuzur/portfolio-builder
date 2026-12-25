# Departures Board

A split-flap board on the wall of a station hall. Every job, project and course is a departure with four columns, and pressing a button makes the whole board clatter round until only the rows asked for are left. Full brief: [147-departures-board](../../briefs/147-departures-board.md).

## What a visitor does

- **Watches the board fill.** It hangs blank for a moment, then rattles into the whole career, row after row.
- **Presses a button.** *Show* picks jobs, projects, skills or education. *By skill* keeps only the jobs and projects that name a skill: the others fall blank first, then the rest move up into the gaps, and the line under the flaps says how many of them there are ("5 of 7 jobs and projects name Design"). A second press brings everything back.
- **Chooses a row.** Its calling points open on the notice below: the employer, the whole role, and what was done there as stops on a line. "Change here for" leads to a project that branched off that job.
- **Turns the page** with "Next departures" when there are more rows than the board holds.
- **Turns on the sound** if they want the rattle. It is off on every visit until then.

From the keyboard, Tab reaches the rows, the board's own buttons and the filters. The up and down arrows, Home and End move through the rows, Enter opens one, and "Back to the board" returns to it. Left and right move along the filters, and up goes from them to the rows.

## What each column means

| Column | Job | Project | Education | Skill |
| :--- | :--- | :--- | :--- | :--- |
| Time | the year it started | the year it started, or ended when that is all there is | the same | the first year a dated job or project names it |
| Destination | the role, or the employer when there is no role | its name | the place of study | its name |
| Platform | the job's place in date order: the first job is 1 | the platform of the job it branched from | blank | the platform of that first job or project |
| Remarks | the year it ended, or "To the present" in red | "Project" and the year it ended | "Study" and the year it ended | how many jobs and projects name it |

Nothing here is a clock time, a real platform or a delay. What the résumé does not say is left blank. The newest of the rows shown is yellow, and the row "Enquiries" is pinned to the bottom of every page.

- **The job a project branched from** is the one whose text names the project, or else the one it shares the most months with. A project with no dates that no job names has no platform.
- **The skill of a row** is worked out by reading. A résumé does not link skills to jobs, so the design looks for each skill's words in the role, summary and highlights of a job and the name, description, highlights and keywords of a project. "Drawing" is named by "drawings"; "Grading and drainage" is named by either half; names of three letters or fewer must match capitals too. Skill groups and project keywords get a button as well. A skill that nothing names has no button, only its row on the board of skills. When the reading is wrong, use `uses` below.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Enamel sign | `basics.name` | never |
| Strip under it | the first sentence of `basics.summary`; if it is missing or longer than 170 characters, `basics.label` or the present job | all are empty |
| Clock | the visitor's own time | never |
| Board | `work`, `projects`, `extras.sideProject`, `skills`, `education` | there is nothing to list |
| "Enquiries" | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Notice at rest | `basics.summary`, `label`, `location`, `extras.why`, `how`, `outside` (or `interests`), `next` | all the texts are empty; the newest row is open instead |

`basics.image` is not used. A part with nothing in it has no button.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `work`, `projects`, `skills`, `education`, `contact` | Which parts are on the board. The order is fixed. |
| `uses` | an object: `{ "CAD": ["Employer or project as written in its name"] }` | Adds jobs and projects to a skill, for work whose text does not mention it. |
| `sound` | `true` or `false` | Whether the Sound button is offered. |
| `colors.wall`, `colors.flap`, `colors.letters` | a hex colour, `#rgb` or `#rrggbb` | The hall, the flaps, the lettering on them. |
| `colors.newest` | a hex colour | The newest row, the pressed button and the focus ring. |
| `colors.sign` | a hex colour | The enamel sign, the line of stops and the links. |
| `colors.remark` | a hex colour | "To the present", the clock's second hand and the "change here" stops. |

Fonts: Oswald and Inter, and Noto Kufi Arabic for Arabic text (all SIL Open Font License), loaded at build time and served from your own site.

## Three widths

- **Desktop (1280px):** twelve rows of 44 cells: 4 for the time, 24 for the destination, 2 for the platform, 14 for the remarks.
- **Tablet (820px):** the same 44 cells, with rows 44px high so that each can be pressed.
- **Phone (390px):** six rows at a time, each of two lines of twenty cells: the destination above, the other three columns below. The sections are one line of buttons, and the skills a second line that is pushed along with a finger.

## How the flaps work

- A cell turns through the characters before its new one, 28 ms a flap and twelve flaps at most, and each row starts 60 ms after the one above. Then it stops, and nothing is drawn until the next change.
- The order on the drum is made from the characters in the résumé. Arabic, Hebrew, Indic, Thai and similar scripts get one wide flap for each whole word. A name, label or summary in a right-to-left script mirrors the columns and the page.
- The flaps are drawn on a canvas. On top of it lies a real table with the same rows, uncut, which is what is pressed, focused and read aloud. After a change screen readers are told "Five departures shown", never the letters in between.
- With reduced motion the final letters are there at once, and the clock has no second hand.
- With scripts off, the whole table and the calling points of every row are printed in order. The same happens if the scripts have not come after five seconds.

## Not done yet

- Column headings, remarks and buttons are in English for every résumé.
- The brief gives no place to the reasons, habits, plans and life outside work in `extras`: they are on the notice at rest. The side project is a row without a time or platform.
- On a phone a destination has 20 cells, not 24. A last word that would be cut to three letters or fewer is left off. The whole text is on the notice.
