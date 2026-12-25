# Trail Profile

The side view that guidebooks print for a long walk, drawn for a working life. One brown line rises and falls over a ruler of years, a red marker stands on it, and the visitor takes the marker along. Full brief: [153-trail-profile](../../briefs/153-trail-profile.md).

The page opens close in, at a wooden signpost with the person's name and one sentence. Then the view pulls back over two seconds until the whole route is in the picture.

## What distance and height mean

**Distance along the line is time.** A year is the same width everywhere on the route, and the years are ruled behind the drawing. There are no kilometres or miles, because there is no place. Three stretches are not to scale, and each one shows it:

- **An entry without dates** gets a dashed line with no years behind it. All of these are the same length.
- **More than three years with nothing dated** are cut to the width of one year, with a break mark on the ruler.
- **The ground before the first date and after the last** is only there for things to stand on. Past the last dated or named thing the line is dashed.

**Height is how long that stage was, and nothing else.** A stage of four years climbs twice as high as one of two years. Every stage starts from the same level and comes back down to it before the next, so the line does not climb with the career: fifteen jobs of one year are fifteen hills of one height. A job that is still going on has not come down yet, so the line stays up after today. Height never says that a job or a period was good, bad, senior or important, and no height is written anywhere.

The small unevenness of the line and the trees mean nothing. They are worked out from the letters of the names, so the same résumé always gives the same drawing. The place of the highest point within a stage is the same for every finished stage.

No real trail, height, distance or place is shown.

## What it shows

| On the route | Comes from | Left out when |
| :--- | :--- | :--- |
| The signpost | `basics.name`; the first sentence of `basics.summary` when it is short enough for a board, otherwise `basics.label` | never |
| The trailhead note | `basics.label`, `basics.location`, the rest of `summary`, and a key to the signs | the parts that are empty |
| Stages, numbered in red | `work`, one climb each | there are no jobs |
| A paler ridge behind the route | a job that ran at the same time as another | no jobs overlap |
| Huts, with a dotted line under the years they took | `education` | there is none |
| Cairns on dashed side paths | `projects`, and `extras.sideProject` with a small flag | there are none |
| Springs | `extras.why`, `extras.how`, `extras.outside` with `interests` | each when it is empty |
| A fingerpost on the dashed path ahead | `extras.next` | it is empty |
| The end-of-trail register | `basics.email`, `basics.url`, `basics.profiles` | there are none |
| The pack list beside the note | `skills` | there are none |

`basics.image` is not used.

## What it does not claim to know

- **Which stage a project belongs to.** The setting `belongs` decides first, then a name in the text (the job names the project, or the project names the job), and last the job whose years it shares most of. The note then says "Branches from stage 2" or only "Same years as stage 2". A dated project in nobody's years stands alone at its date. Projects with no date and no named job stand together after the last date.
- **Where a skill was learned.** A skill goes into the pack at the first stage, hut or cairn whose own words name it, or where the setting `packed` says. Every other skill is in the pack from the start.
- **When the person's own words apply.** Springs stand at the low ground between stages, spread evenly.
- **Two jobs at once.** One line can hold only one of them. The route takes the set of jobs that covers the most, and the others stand behind on their own true dates.
- **A year without a month** is taken as the middle of that year.

## Getting along the route

| | |
| :--- | :--- |
| Mouse or finger | Drag the marker, or drag anywhere on the drawing. Dragged fast, the view stays wide and only names pass. Slowed down near a waypoint, the view moves in, the hatching gets finer and the note opens. Let go between two waypoints and the walker goes on to the next. |
| Press or tap | A sign, or a tick on the ruler, goes straight there. |
| Wheel | Walks along the route. Over a note that is long enough to scroll, it scrolls the note. |
| Keyboard | The marker is a slider: arrow keys go from waypoint to waypoint, Page Up and Page Down go three, Home and End go to the trailhead and to the end. Escape shows the whole route. Left and right also work from the buttons on the page. |
| Buttons | Previous and next on the card, "Whole route", and "Read as a list". |

**Read as a list** is the same route as an ordered list with every text in full. It is also the page that visitors get with scripts off, under a still drawing, and the page they get if the scripts never arrive. Screen readers have the names and dates of all waypoints as an ordered list beside the slider.

With reduced motion the camera stays at the whole route, the marker jumps, and the chosen sign is ringed.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `extras`, `contact` | Which parts are on the route. Their order is fixed by time. The signpost with the name is always there. |
| `opening` | `true` or `false` | `false` skips the pull back from the signpost. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | Which way the trail runs. `auto` goes by the script of the name. |
| `belongs` | `{ "Project name": "Employer name" }` | Puts a project on the side path of that job. |
| `packed` | `{ "Skill": "Job title, employer, project or school" }` | Where that skill goes into the pack. |
| `colors.paper`, `ridge`, `slope`, `water`, `marker`, `text` | hex colours | The paper; the line and all brown line work; the ground; springs and today's line; the marker and waypoints; the lettering. |

A value that is not valid is ignored.

## Widths

- **Desktop (1280px):** the route across the page, the signpost standing at its start, and the card below walking along under the marker, with the pack list beside the note.
- **Tablet (820px):** a taller drawing, and one card across the page under it. A point on the card's edge follows the marker.
- **Phone (390px):** the drawing is a band over the top third, scrubbed with a thumb, and the note fills the rest and scrolls. The band is too low for a readable signpost, so the name stands large at the top of the first note.
- **A phone on its side** has the drawing and the note next to each other.

## Fonts

Alegreya Sans, Alegreya and Overpass Mono (SIL Open Font License), with Noto Sans for Greek, Cyrillic, Arabic, Hebrew, Devanagari and Bengali where those lack letters. All are served from your own site.

## Not done yet

- **The dip between stages.** The brief says the line dips by a fixed amount. Here it comes down to a fixed level instead, because a fixed amount would leave each stage standing higher than the one before.
- **Short stages.** The brief merges stages shorter than a year on the whole route. Here neighbours also share a label ("Stages 4–6") when the screen has no room to name each one. Their hills are always drawn one by one.
- **The first three cairns of a stage** are the first three that the résumé lists for it. The rest are behind the marker with a plus.
- **The design's own words are English** ("Trailhead", "Pack list", "Whole route"), also when the route runs from right to left.
- **Chinese, Japanese and Korean** use a font from the visitor's own device.
- **Cairns on narrow screens.** On the whole route on a phone, neighbouring cairns can overlap. They come apart when the view moves in.
- **A current job on the page without scripts** is drawn to the end of the last year the résumé names, because today's date is known only in the visitor's browser.
