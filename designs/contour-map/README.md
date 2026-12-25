# Contour Map

A walker's map with the colour taken out: cream paper, brown contour lines, woods and water. The country on it does not exist. It is raised from the person's working life, one mountain for each job, joined by a dashed path that runs from the water where it began to a viewpoint at the end. Full brief: [139-contour-map](../../briefs/139-contour-map.md).

The visitor drags the sheet, or follows the path from summit to summit. The view travels along the ridge, not straight across it, and as a summit reaches the middle its rings draw in and settle around the triangle. The lines drift by a pixel or two, like still water.

## What the ground means

- **The height of a summit is a date and nothing else:** the date the job ended. It is never a judgement. From one dark line to the next is a round number of years (1, 2, 5, 10 or 20, whichever keeps the ridge walkable), given at the foot of the sheet, and on a mountain the dark lines from the years of its job carry their year.
- **A job that has not ended** stands at the newest date found anywhere in the résumé, and at least a year above its own start. Today's date is not used, so the page is the same on any day it is opened. Its note says "now".
- **Several achievements in one job** are several triangles on one mountain, all of the same height. Five at most; the rest are listed in the note of the last one.
- **A pass** dips five lines below the lower of its two mountains. That is only so that there is a pass, and its label gives the year of the change, not a height.
- **Jobs without dates:** when any job has no date, no year is drawn. Each mountain stands one dark line above the one before it in the résumé, and the foot of the sheet says so.
- **Everything else** (spurs, streams, woods, the lowland) is invented, always in the same way for the same name.

## What it shows

| On the sheet | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Title block | `name`, `label`, `location`, first sentence of `summary` | the name is always there |
| Tarns, where the path begins | `education`, one each, four at most, the rest in the last note | there is none; the path then starts at the foot of the first mountain |
| Mountains and summits | `work` and its `highlights` | there are no jobs: one unnamed hill is left |
| Passes | the dates and positions of the jobs on both sides | there is one job |
| Huts | `projects` | there are none |
| Words along the contours, and the common land | `skills` | there are none |
| Viewpoint, "The view from here" | the rest of `summary`, `extras.why`, `how`, `next`, `outside` (or `interests`), `sideProject` | all are empty |
| "Corrections to this sheet may be sent to" | `email`, `url`, `profiles` | all are empty |

**Huts** stand on the mountain whose words name the project, or else on the one whose years it shares most of, at the height of the project's own date as near as the slope allows. A project with no date and no mention stands apart in the valley, and its note says why.

**Skills** have no dates in a résumé. A skill is lettered on the first mountain whose own words, or whose huts' words, hold it, between the heights where that job began and ended, as near as there is room. The others are lettered around a low knoll called the common land, which makes no claim about when they were learned. Every skill is in the note there.

## Getting around

| | |
| :--- | :--- |
| Mouse, finger, trackpad | Drag the sheet; it glides on a little. Choose a sign to open its note. Press or drag on the small map to jump. |
| Next, and the arrow beside it | The next or last stop along the path. |
| Keyboard | The arrow keys walk the path. `Tab` goes from sign to sign and the sheet comes along; `Enter` opens a note and `Esc` closes it. |
| Hold the lines still | Stops the drift. |

A triangle or hut that has been visited is filled in, and so is the summit's dot on the small map. With reduced motion the lines are still and the view jumps. The drift also stops when the page is hidden or out of sight, and on a computer that cannot keep up. Without WebGL 2 the same lines are drawn once and stay still. With scripts off the page is a drawing of the first stretch of the path with every note in full below it.

## Widths

- **Desktop (1280px):** title block top left, the small map below it, notes at the right edge of the sheet.
- **Tablet (820px):** the small map moves to the top right and notes lie along the foot of the sheet, with the skills and the two sides of a pass in columns.
- **Phone (390px):** the title block is a strip with the name; it unfolds to the rest, the scale and the contact links. Notes rise from below, above the Next button. The land is drawn smaller, the lettering is not (never under 13px), so fewer words are set.

When the name is in a right-to-left script the range runs from right to left and the panels change sides. Scripts whose letters join are set straight on the slope and not bent along it.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `education`, `skills`, `work`, `projects`, `about`, `contact` | What is on the sheet. Remove one to leave it off. The order is fixed. `about` is the first sentence in the title block and the viewpoint. |
| `drift` | `true` or `false` | Whether the lines move. |
| `colors.paper`, `contour`, `index`, `water`, `wood`, `ink` | a hex colour, `#rgb` or `#rrggbb` | Paper, contour lines, dark lines and path, water, woods, lettering. |

Fonts: Sorts Mill Goudy and Cabin, with Noto Sans, Noto Naskh Arabic and Noto Sans Hebrew for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- **What was said at a pass.** The brief wants the note at a pass to say how the person got from one job to the next. A résumé does not hold that, so the note gives the two positions, their dates and the time between them.
- **Skills in the order they were gained.** A résumé does not give that either; see "Skills" above.
- "Next summit" stops at passes, huts and tarns too, and says which is next, so that nothing on the path is skipped.
- The map's own words ("Next summit", "Common land") are in English whatever the résumé's language.
- Chinese, Japanese and Korean use the face on the visitor's own device.
- On a crowded mountain some words find no room. They are shown when the sign is pointed at, and are always in its note.
