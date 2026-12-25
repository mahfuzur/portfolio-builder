# Synthwave Horizon

One evening's drive. A road runs over a glowing grid toward a huge striped sun, and scrolling moves the camera down it. The ground rises and falls, so each part of the résumé stays hidden behind a crest until the camera comes over the top, and at every horizon the sun is lower, until the last one is under stars. Full brief: [117-synthwave-horizon](../../briefs/117-synthwave-horizon.md).

## What a visitor does

- **Watches the opening.** The camera starts low on the grid beyond the name, rises between its letters and pulls back until they hang in the sky. It takes three seconds, once, and scrolling skips it.
- **Scrolls to drive.** The camera slows at every board and turns a little toward it. Between two horizons it climbs a crest and the next signs come up from behind it.
- **Goes straight to a horizon** with the small suns at the top right, which also count the ones passed.
- **Presses a board further down the road** to drive to it, or "Read on" to open a long text in a flat panel.

By keyboard, the arrow keys, Page Up, Page Down and Space go from board to board, Home and End to the first and last. Tab goes through the links, and the camera follows.

## What it shows

| Horizon | Comes from | Appears as | Not there when |
| :--- | :--- | :--- | :--- |
| the sky | `basics.name`, the first sentence of `summary` (or `label`, or the latest job) | chrome capitals and a line of script | always there |
| `about` | `label`, `location`, `summary`, `extras.why`, `how`, `outside` (or `interests`), `sideProject` | boards | all are empty |
| `experience` | `work`, newest first | a board for each job | there are no jobs |
| `projects` | `projects` | a plaque and a monument for each; ten shapes, in order | there are none |
| `skills` | `skills` | a gantry over the road for each group, its skills signed like destinations | there are none |
| `education` | `education` | a milestone for each | there is none |
| `contact` | `email`, `url`, `profiles`, `extras.next` | a lit sign under the stars | there are no links |

A missing part takes its horizon with it and the road is shorter. `next` moves to `about` when there is no contact sign. More than ten entries at one horizon: nine boards, and a tenth that lists the rest. A board holds about seventy words; what does not fit is in its panel.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which horizons exist. Their order does not change. |
| `opening` | `true` or `false` | Whether the camera flies through the name first. |
| `evening` | `true` or `false` | Whether the sun sets along the way. With `false` it stays half set and the last horizon is not dark. |
| `colors.night`, `dusk` | a six-digit hex colour | The sky, the plain and the boards. |
| `colors.magenta`, `yellow` | a six-digit hex colour | The sun, the road's edges, the light under the letters, dates. |
| `colors.grid` | a six-digit hex colour | The grid, the gantries, second lines on boards. |
| `colors.chrome` | a six-digit hex colour | The metal and the text. |

A value that is not valid is ignored.

## Widths

- **Desktop (1280px):** boards stand left and right of the road by turns, the heading across from the first, monuments across from their plaques.
- **Tablet (820px):** the name in two rows, the heading over the road, monuments rising behind their plaques. The camera pulls over to the side of each board.
- **Phone (390px):** a higher camera and one board at a time in the middle of the road, text at 17px, monuments standing across it. The scene is drawn at half resolution.

## Without 3D, without scripts, without motion

Every board is ordinary page text laid over the scene, so it can be selected and is read in order under real headings. The page is sent as plain panels over a flat sun and grid, and stays that way without scripts or WebGL 2. With reduced motion there is no travel: each stop is a still picture, and one fades to the next.

At rest the scene draws half as often, and after a minute it stops until the page is touched. A computer that cannot keep up gets a coarser drawing by itself.

## Files

`model.js` turns the résumé into horizons and boards, `road.js` is the shape of the road and the scroll, `drive.js` places the boards and moves the camera, `scene.js` and `shaders.js` draw, `lettering.js` turns any text into chrome, `monuments.js` holds the ten shapes.

Fonts: Audiowide, Yellowtail, Exo 2 and Noto Sans (SIL Open Font License; Yellowtail is Apache 2.0), loaded at build time and served from your own site.

## Not done yet

- On a phone a long name may take three or four rows instead of two, because two would be too small to read.
- Yellowtail and Audiowide have Latin letters only. Names in other scripts get the same chrome over Noto Sans or the visitor's own font, and the sentence under them is set upright.
- The design's own words ("Experience", "Read on", "Scroll to drive") are English only.
- On a phone held sideways the boards are short, and most of a long text is in the panel.
