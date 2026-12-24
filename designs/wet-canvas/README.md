# Wet Canvas

A painter's canvas that is still wet. The name is bare canvas that the paint flows around, the pointer is a loaded brush, and the rest of the page is a walk along a gallery. Full brief: [003-wet-canvas](../../briefs/003-wet-canvas.md).

## What a visitor does

- **Paints.** The mouse carries one of four brushes, each loaded with two tones. Paint is pushed, mixed and left to drip; the letters stay clean. On a touch screen a brush has to be tapped first, so a thumb can still scroll; tapping it again puts it down. Choosing a brush from the keyboard lays one stroke. **Repaint** starts the picture again.
- **Walks.** On a wide screen, scrolling moves along the mural while a small boat keeps pace. Each scene is painted as it comes into view.
- **Finds the canvas again.** Whatever was painted at the top hangs framed on the last wall, and can be saved as a picture.

## What it shows

| Wall | Comes from | Hidden when |
| :--- | :--- | :--- |
| The wet canvas | `basics.name`, `label` (or the newest job), `location`, the first sentence of `summary` | never |
| `story`: the mural | `education` as the first scene, then `work` oldest to newest | both are empty |
| `study`: the easel | the rest of `summary`, `extras.why`, `extras.how`, `extras.next` | all are empty |
| `work`: small works | `projects`; nine are hung, the others are listed | there are no projects |
| `side`: still on the easel | `extras.sideProject` | it has no name |
| `outside`: the kites | `extras.outside`, one kite for each of `interests` (six at most) | both are empty |
| `skills`: the pigment chart | `skills`, one pigment for each group | there are no skills |
| The last wall | `basics.email`, `url`, `profiles`, and the visitor's painting | never |

On a tablet held upright each painting has its label beside it, on alternating sides; on a phone the label comes under it, and the hero picture stops above the text.

Beyond eight jobs the earliest share one "Early years" scene, which lists them all. When the labels are too long to stand under the mural, and on smaller screens, each chapter gets its own canvas instead. Pictures come from the résumé's own words: a title always gives the same painting. `basics.image` is not used.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `story`, `study`, `work`, `side`, `outside`, `skills` | Which walls exist, and their order. The first canvas and the last wall are always there. |
| `brush` | `"naples"`, `"vermilion"`, `"celadon"` or `"prussian"` | The brush the visitor starts with. |
| `colors.prussian`, `colors.vermilion`, `colors.naples`, `colors.celadon` | a six-digit hex colour | The four pigments, in every painting and on the walls. `prussian` must be dark, since the bare lettering is read against it; `naples` and `celadon` must be light, since text is printed on them. |
| `motifs` | an object: `{ "Employer name": "harbour" }` | Chooses the landscape for a job: `hills`, `town`, `bridge`, `harbour`, `field`, `peaks`, `lighthouse`, `woods`, `mill` or `orchard`. Any other job gets one from its title. |

Fonts: Gloock and Sorts Mill Goudy, with Noto Serif, Noto Naskh Arabic, Noto Serif Hebrew and Noto Serif Devanagari for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Fallbacks

With reduced motion every painting is shown finished, and the mural is stacked. Without WebGL2 the same strokes are drawn once on a plain canvas, and the brushes are not offered. Without scripts the page is ordinary text.

## Not done yet

- Chinese, Japanese and Korean names use a serif font from the visitor's own computer, because the web fonts for them are very large.
- A résumé has no field for a landscape, so the brief's "tag on the job" is the `motifs` setting.
- Headings and hints are in English, also on a page that reads from the right.
