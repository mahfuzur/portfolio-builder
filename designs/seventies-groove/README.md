# Seventies Groove

Five fat stripes, orange, rust brown, mustard, avocado and cream, run through the whole page like the paint along the side of a camper van. Each belongs to one part of the résumé, and in its own scene it swells until it can hold that part's words. Full brief: [048-seventies-groove](../../briefs/048-seventies-groove.md).

## What it shows

| Scene | What the ribbon does | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| First screen | Sweeps in from the upper left and bends round a sunrise of half-circles behind the name | `basics.name`, `label`, `location`, and the first sentence of `summary` (or of `extras.why`) | never |
| About | The cream band opens into a rounded panel | the rest of `summary`, `extras.why`, `extras.outside`, `interests` | all are empty |
| Experience | The orange band opens and sways, and jobs ride on it on pills, four to a scene | `work` | there are no jobs |
| Projects | The brown band leaves its place and ties a loop round each project, four to a scene | `projects`, then `extras.sideProject` marked "On the side" | both are empty |
| Skills | The mustard band splits into stripes that peel off one by one, one for each group, with a pinstripe between | `skills`, `extras.how` | both are empty |
| Education | The avocado band arches over the list | `education` | it is empty |
| Contact | All five bands run straight off the edge, with a link on each | `basics.email`, `profiles`, `url`, `extras.next` | all are empty |

An item shows up to 80 words. The rest is behind "More", and the ribbon makes room when it opens and closes. A sixth link joins the first band, a seventh the second, and so on. A page without Contact lets the ribbon run off its last edge.

## What a visitor does

Scrolls. Each band opens on a soft spring as its scene arrives. Slow scrolling leans the ribbon a little; fast scrolling sends a wave down it, one band bulging after the other. Page Down, Page Up and the up and down arrows go scene by scene, and screen by screen inside a scene taller than the window.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which scenes there are. Their order is fixed, because the ribbon runs through them in this one. The first screen is always there. |
| `grain` | `true` or `false` | The speckle on the bands. |
| `colors.orange`, `brown`, `mustard`, `avocado`, `cream` | a hex colour | The five bands. The words on each band are set in ink or cream, whichever reads better, and darkened or lightened until the contrast is at least 4.5 to 1. |
| `colors.paper`, `colors.ink` | a hex colour | The page behind the ribbon, and the text. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: Shrikhand for the name and titles, DM Sans for text, Noto Sans (with its Arabic and Hebrew cuts) for other scripts. Chinese, Japanese and Korean use a heavy face from the visitor's own device.

## Widths

- **Desktop (1280px):** openings take about 60% of the width and move from side to side. Loops hang on both sides of the brown band.
- **Tablet (820px):** a larger sunrise with the name on two lines, openings about three quarters wide, loops still in two columns, and stripes and arch as tall as the screen allows.
- **Phone (390px):** the ribbon is 56px wide. It sweeps across between scenes, runs down the right edge on the first screen and beside About, and down the left edge after that. Openings take the rest of the width. Loops stand in one column.

Right-to-left résumés mirror the ribbon and the layout. With reduced motion everything is open and still from the start. Without scripts a still ribbon stands behind the page and the words sit on plain bands.

## How it is built

`model.js` turns the résumé into scenes. `index.jsx` and `groove.module.css` lay out the words. `groove.js` measures them and lays the ribbon round them, using the lines, arcs and parallel edges in `geometry.js`. The rough edge is drawn into the shapes and the grain is one small tile, so no filters run. Drawing stops when nothing moves.

## Not done yet

- The About panel opens just below the sunrise, not beside it, so the first screen stays a poster.
- The page behind the ribbon is a shade lighter than the brief's cream. On cream itself the fifth stripe would disappear.
- The brief sets cream text on avocado, which reaches only 3 to 1. The Education text stands under the arch instead, and a link on the avocado band is set in dark brown.
- The mustard band splits into broad stripes that carry the words, with one thin pinstripe between each two. The brief asks for thin pinstripes with labels.
- On phones and tablets a double-barrelled name may take three lines, not two, when that lets it be clearly larger.
- Scene titles and small labels ("About", "More", "On the side") are in English, whatever language the résumé is in.
- Looked at only in Chrome.
