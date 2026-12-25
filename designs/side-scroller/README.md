# Side-Scroller

A walk instead of a page. A small figure in a red coat sets off under a wooden arch with the person's name on it and follows one long path of cut-paper scenery: a meadow, a school on a hill, a street for each job, a workshop yard, a post box. Signposts open their text above the band as they are passed. Nothing chases the walker and there is nowhere to fall. Full brief: [098-side-scroller](../../briefs/098-side-scroller.md).

## What it shows

| Stage | Comes from | Left out when |
| :--- | :--- | :--- |
| Home meadow: the arch, the banner, up to four signposts | `basics.name`; the first sentence of `summary` (or `label`); the paragraphs of `summary`; `label` and `location` in the first caption | never, but signposts and banner go when there is nothing to put on them |
| The school on the hill (named after the school when there is one) | `education`, a signpost per course | there is none |
| A street per job, oldest first | `work`: position, dates and `summary` on the first signpost, then one signpost per highlight, four at most. The fourth holds the rest. | there are no jobs |
| Early roads | the oldest jobs, when there are more than ten. The newest eight keep a street, and those streets are narrower. | ten jobs or fewer |
| Workshop yard | `projects`, one crate each. A paper model made from the project's name stands up out of it. | there are none |
| Post box | `email`, `url`, `profiles` | all are empty; the path then ends at a gate |
| Parcels under kites | `extras.why`, `how`, `outside` (with `interests`), `next`, `sideProject` | each when empty |
| Badges on the path, and the satchel | `skills`: each keyword, or the group's name when it has none. The shape and colour stand for the group. | there are none |

A badge lies at the first stage whose own text names the skill, and the satchel marks it "named here". A résumé does not say where the other skills were learned, so those are spread evenly along the walk and the satchel says so.

The day passes along the way, from morning at the arch to dusk at the last stage: the sky, the hills, the sun and the mat around the band change, windows and street lamps light up. At each new stage a fresh sheet of sky slides across, with the stage's name on it, while the ground runs on.

## What a visitor does

| | Keyboard | Gamepad | Touch or mouse |
| :--- | :--- | :--- | :--- |
| Walk | Left and right arrows, or A and D | Stick or directional pad | Hold an arrow button; tap a place, a sign or a crate in the band |
| Jump | Space, up arrow or W | South button | Jump button; tap a parcel to walk there and jump |
| Next or previous signpost | The two arrows beside the caption | | The same |
| Go to a stage | Tab to the rail, Enter | Shoulder buttons | Tap the rail |
| Satchel | S | West or north button (east closes it) | Satchel button |

Nothing depends on playing well. Holding one key walks the whole route, the caption's arrows turn from sign to sign, parcels can be opened in the satchel without a jump, and "Read as page" prints everything at once under headings. The address names the stage (`#workshop-yard`), so it can be shared; `#page` opens the reading page.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `extras`, `contact` | What is on the walk. Leave one out to drop it. The order of the walk is fixed. |
| `day` | `true` or `false` | `false` keeps the whole walk in the morning. |
| `pace` | a number from `0.5` to `2` | Walking speed. |
| `colors.coat` | a hex colour | The coat, the flags and the accents. |
| `colors.sky`, `hills`, `grass`, `earth`, `ink` | hex colours | The morning sky and hills (later hours keep their own), the ground, and the text. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: Baloo 2 for titles and signposts, Nunito Sans for captions, Noto Sans (with its Arabic and Hebrew cuts) for other scripts. Chinese, Japanese and Korean use a face from the visitor's own device.

## Widths

- **Desktop (from 1000px):** the band is 420px tall across the whole window; the caption stands above it in two columns, title and text; the rail, the satchel and the row of badges are below. On a large monitor the band grows.
- **Tablet (820px):** the caption is set larger in one column, with walk and jump buttons under the badges. A rail that is too long slides sideways and follows the walker.
- **Phone (390px):** the band is 200px at the top, with signs and lettering drawn larger in it; the rail is under it, the caption fills the middle, and the buttons are at the bottom.

A phone on its side gets a 190px band and scrolls a little. Right-to-left résumés walk from right to left, with scenery, rail and keys mirrored. With reduced motion the layers move as one, stage changes cut, and going to a stage or sign is immediate. Without scripts, or if the drawing fails, the reading page is shown. That page is also what gets printed.

## How it is built

`model.js` turns the résumé into stages, signs, parcels and badges. `world.js` decides where each stands. `paper.js` is the pen: shapes with a shadow, a cut edge and paper grain. `art.js` has every drawing. `scene.js` paints the five layers into strips, keeps those and moves them, and draws what changes on top. `engine.js` reads keys, buttons, pointer and gamepad and moves the walker. `lettering.js` fits the name on the arch. `index.jsx` and `Pieces.jsx` are the page around the band; all its text is ordinary text.

## Not done yet

- The brief has skills sorted by where they were learned. A résumé does not say, so only skills that a stage's own words name are placed by it.
- The brief gathers the oldest jobs on the early roads from fifteen jobs on. Here it happens from eleven, so the rail stays readable.
- Stage names, buttons and hints are in English, whatever language the résumé is in.
- The words on signs and crates are painted, and long ones are shortened there. The caption and the reading page have them in full.
- The gamepad was tried with a simulated pad in Chrome, not with a real one.
- Looked at only in Chrome.
