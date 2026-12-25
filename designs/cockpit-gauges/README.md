# Cockpit Gauges

An instrument panel in grey wrinkle paint: six round dials at even angles round a compass, a stamped name plate above, a row of guarded switches below. Each switch wakes one set of instruments, and each set is one part of the résumé. Full brief: [160-cockpit-gauges](../../briefs/160-cockpit-gauges.md).

The panel is drawn in code and invented for this design. It copies no real aircraft's layout and carries no maker's name.

## What a visitor does

| | How |
| :--- | :--- |
| Wake a set, or put it to sleep | Its switch, its dark dial, or the shutter over its window. Any number of sets can be on together |
| Choose an entry | Press near its tick, or drag round the dial with a mouse. The needle swings there and the window beside it changes. The two arrows in the window do the same |
| Read the person's own words | Press a heading on the rim of the compass. The card turns until that heading is under the orange mark |
| Read two sets at once | With Flight Log and Routes both on, an ivory needle on the log points to the job the chosen project was done in. The buttons at the foot of both windows go from a job to its projects and back |
| Keyboard | `Tab` goes from instrument to instrument, `Space` flips a switch or wakes a dark dial, the arrow keys go round the ticks (right and up are clockwise), `Home` and `End` go to the ends |

When the page opens the lamps warm and every needle sweeps to full scale and back, clockwise round the ring. Touching anything ends that at once.

## What each dial counts

Every reading is a number of years or a number of entries. None is a score.

| Dial | Switch | What the needle reads | The drum | With nothing to report |
| :--- | :--- | :--- | :--- | :--- |
| Log | Flight Log | The year the chosen job began, on a rim of years. Arcs are jobs, as long as they lasted; jobs held at the same time lie side by side | That year | A job with no dates has a small dot at the foot of the dial. If no job has dates, the rim counts jobs instead |
| Log, ivory needle | Flight Log and Routes | The year the job of the chosen project began | | The needle is put away |
| Time | Flight Log | How long the chosen job lasted. The scale ends at the first round number past the longest job | Years and months, or years alone when the résumé gives no months | "No dates" |
| Routes | Routes | Which project of how many, in the résumé's order | Its number, and how many there are | |
| Systems | Systems | One small gauge for each group of skills: years in use, on one scale for all | The same, in whole years | A dash. The needle stays on its stop |
| Training | Training | Which course of how many | The year it ended | "No dates" |
| Radio | Radio | Which link of how many | | |

- **Years in use.** A résumé does not say when a skill was used, so the texts are read. A group is in use during the dated jobs and projects whose own words contain its name or one of its skills; overlapping years count once. Word endings are ignored, "Grading and drainage" is found by either half, and a name of three letters or fewer has to match its capitals. The window lists what was counted. Use the `uses` setting when the reading is wrong.
- **Which job a project belongs to.** The job whose text names the project, or whose employer the project names; otherwise the job whose dates cover at least half of it. Use the `posts` setting to say so yourself.
- **Dates.** A job without an end runs to the visitor's own date. A date given only as a year stands at the middle of that year.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Name plate | `basics.name`; the first sentence of `basics.summary` when it is 110 letters or fewer, otherwise `label` | never |
| Compass | `label`, `location` and the rest of `summary`; `extras.why`, `how`, `outside` with `interests`, `next`, `sideProject`; then one heading for each set | each heading when it is empty |
| Flight Log | `work` | there are no jobs |
| Routes | `projects`: twenty to a ring, then an inner ring. Past forty, the oldest share one tick marked "Earlier" | there are none |
| Systems | `skills`, six gauges at a time | there are none |
| Training | `education` | there is none |
| Radio | `basics.email`, `url`, `profiles` | there are none |

A set with nothing in it has no switch, and its holes are covered with blank plates. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `log`, `routes`, `systems`, `training`, `radio` | Which sets are fitted. Their places are fixed. Without `log`, projects are not tied to jobs. |
| `start` | any of the same | Which sets are on when the page opens. |
| `powerUp` | `true` or `false` | The sweep of the needles when the page opens. |
| `posts` | an object: `{ "Project name": "Employer name" }` | Says which job a project belongs to. |
| `uses` | an object: `{ "Group name": ["Employer or project name"] }` | Adds jobs and projects to a group's years. |
| `colors.panel`, `face`, `ink`, `needle`, `range`, `placard` | a hex colour, `#rgb` or `#rrggbb` | The metal, the dial faces, the markings and text, the needles, the arcs in use, and the titles of the windows. |

Fonts: B612 and B612 Mono, with Noto Sans for other scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Three widths

- **Desktop (1280px):** everything on one screen. Each dial has its window on the outer side of the ring, under a metal shutter while its set is off. On a wide, low screen the windows take the room at the sides. Under about 760px high the page scrolls.
- **Tablet (820px):** the ring fills the width, the switches lie under it, and the windows that are on follow in pairs. The list of all job lengths is on desktop only; the Time dial still reads the chosen one.
- **Phone (390px):** the compass fills the width and the switches stay at the bottom edge. Live dials stand two abreast with their windows beneath; dark ones are not shown. The Time dial appears when it makes up a pair.

For a person whose name or summary is in a right-to-left script the switches run from the right. The dials always turn clockwise.

## Without motion, without scripts

With reduced motion the needles, drums, switches and shutters go straight to their places and there is no sweep. Without scripts the page is the name plate with every part of the résumé printed beneath it. If scripts are allowed but never arrive, the same text appears after seven seconds, below the unlit panel.

## Not done yet

- The brief gives a project three lines. Its window here holds the whole entry and scrolls when it is long.
- The brief drops a striped flag over any instrument with nothing to report. The small Systems gauges show a dash instead, so that no skill looks faulty. The larger dials have the flag, in plain grey, worded "No dates".
- The page's own words (switches, dials, headings) are in English only.
- Word endings are only trimmed the English way. In other languages a skill is counted when it is written the same way, or through `uses`.
- Chinese, Japanese and Korean text uses the visitor's own system font, because the Noto fonts for those scripts are too large to send.
