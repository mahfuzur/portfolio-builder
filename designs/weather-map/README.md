# Weather Map

A synoptic chart drawn over an invented coast, where the weather is a working life. Drag the slider along the bottom and the pressure lines bend, close up over one town, hold there, and give way to the next. Full brief: [132-weather-map](../../briefs/132-weather-map.md).

On load the whole career crosses the map once, in three seconds. After that nothing moves until the visitor moves the slider.

## What each kind of weather comes from

The weather says what kind of thing something is, when it was and how long it lasted. It never says how it went: there are no storms, no fair spells and no scores.

| On the chart | Comes from |
| :--- | :--- |
| **L**, a low | `work`: one for each job, always an L. It stands over a station named for the employer. |
| **H**, a high | `education`: one for each school. Another high stands offshore all the time for `extras.outside` (or `interests`). |
| **The lines round a centre** | Years there. One line is one year, and the year is written on it. When the longest job is over 10 years a line is two years, over 20 it is five, over 50 ten. Without dates every system has the same lines. |
| **Fronts** | `projects`. A front grows from its start date and swings out in the year it finished. Blue with triangles and red with half circles take turns in order of finishing, only so that neighbours can be told apart. |
| **The two-coloured front that stays still** | `extras.sideProject`, shown at "Now" |
| **Two centres at once** | Two jobs, or a school and a job, in the same year |
| **Slack lines** | A gap. The synopsis then only offers what lies on either side. |
| **The wind rose** | `skills`: one spoke for each group (see below) |
| **The coast, and where the towns stand** | The person's name, through a random number generator. Stations run from west to east in the order of the work. |
| **The barbs at the stations** | The field itself: they lie along the lines. |

The boxes hold the name with one sentence (the first of `summary` when it has at most 110 characters, otherwise `label`), and "Issued by" with `email`, `url`, `profiles` and `location`. `basics.image` is not used. The synopsis has the words in full: the jobs, schools and projects of that year, and at "Now" also `summary`, `extras.why`, `extras.how`, `extras.next` (as "Outlook"), the skills, a key, and a list of everything on the chart.

A part with nothing in it is not drawn. With only a name there is just the title box over the empty chart.

## Getting around

- **Drag** the handle, or press anywhere on the slider. The weather follows about half a second behind.
- **Arrow keys** move one year, Page Up and Page Down five, Home and End go to the first year and to now. The buttons at either end of the slider do the same by touch.
- **Press a station, a front, the H or the rose** to read only that. The slider goes to a year when it was on the chart, unless it is there already.
- **The list "Everything on this chart"**, at the end of the synopsis for "Now", opens each entry without the map.
- **With reduced motion** the chart is redrawn still at each step and the opening is skipped.
- **With scripts off**, or if they never arrive, everything prints as a dated list under one still chart.

## How it reads the résumé

- **A front leaves the job that was going on when the project finished**, the latest begun if there were two. A résumé does not link projects to jobs, so the synopsis never claims it.
- **A year with no month** counts as spring of that year. When one job ends and the next begins in the same year, the newer one then prevails at that stop, and both are in the synopsis.
- **No dates.** An entry without dates is spaced evenly between its dated neighbours and says "No dates given". Its mark on the slider is hollow. When nothing has a date the slider counts steps.
- **Still going on:** a job with a start and no end, or the newest job when it has no dates.
- **Spokes.** A quarter of a spoke grows with the years. The rest grows while an entry that names the group, or a skill in it, is under way. A group that no entry names grows to half length, because its absence proves nothing. Word endings are trimmed the English way.
- **Crowding.** Only the systems of that year and the ones just before and after carry a name, and a neighbour's name gives way where a front needs the room. Every circle can still be pressed, and shows its name under the pointer or the keyboard focus.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `opening` | `true` or `false` | Whether the career crosses the map once on load. |
| `sections` | any of `education`, `work`, `projects`, `skills`, `outside`, `contact` | Which parts are shown. Remove one to hide it; the order is fixed by time. `projects` includes the side project. |
| `colors.paper`, `colors.sea`, `colors.land` | a hex colour, `#rgb` or `#rrggbb` | The boxes and the synopsis, the water, and the land. |
| `colors.ink` | a hex colour | Lines, letters and text. |
| `colors.cold`, `colors.warm` | a hex colour | The two kinds of front. |

Fonts: Chivo and Chivo Mono (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the chart on the left two thirds, the synopsis on the right third, the slider under both.
- **Tablet (820px, upright):** the chart across the page, the slider beneath it, and a synopsis whose headings hang to the left of the text.
- **Phone (390px):** the title becomes a strip above the chart, the slider is 56px high with a 56px handle, and the rose keeps its numbers only. "Issued by" is a button that opens the links in the synopsis.

The stations, fronts and names are placed anew for each size, so that they keep clear of the boxes. A name in a right-to-left script mirrors the page: the slider and the weather then run from right to left.

## Departures from the brief

- The slider can rest anywhere, not only on a year. The synopsis covers the year it is in.
- The opening leaves the synopsis on "Now" while the years go by, so that text does not flicker past and is not read out fourteen times.
- The current year and "Now" are one stop.

## Not done yet

- Chivo has no Arabic, Hebrew, Chinese, Japanese or Korean letters. Those scripts use the visitor's own fonts.
- The page's own words are in English only.
- On a phone, with many projects in one year, front names can touch each other. All of them are in the synopsis.
