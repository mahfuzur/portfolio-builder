# Worlds Within

Five cut-paper worlds, each held by one object in the world before it: a valley, a room, a box, a map, a seed. Scrolling only changes scale. Deeper is earlier, and inside the seed is the sky above the valley again. Full brief: [005-worlds-within](../../briefs/005-worlds-within.md).

## What a visitor does

- Scrolls, pinches, or presses the arrow keys or Page Up and Page Down to travel. Left between two worlds, the view goes on to the nearer one.
- Presses the terracotta object (or its yellow tag) to go in. It warms to yellow as the pointer nears it.
- Chooses a dot on the rail to go straight to a level, or the signpost under the dots for the contact links.
- Presses a labelled job or a small project object to find it in the panel. Projects open there.

## What it shows

| World | Holds | Exists when |
| :--- | :--- | :--- |
| The valley | name, first sentence of `basics.summary` on the ridge (else `label`, else the current job), the rest of the summary, `label`, place, `extras.outside` (else `interests`), the first four contact links on a signpost (the rail has them all) | always |
| The room | the newest period of `work`, its `projects`, `extras.sideProject` | there is a job, project or side project |
| The box | the period before that | there are two jobs or more |
| The map | `skills` as place names, `education`, `extras.how`, and the oldest period when there are nine jobs or more | there are skills or education, or nine jobs |
| The seed | `extras.why`, `extras.next`, and one ring for each year between the first and last date in the résumé | always |

- A world draws at most four jobs and four projects. The panel lists all of them.
- A project goes to the job that mentions it, else to the job it shares most time with. Projects without dates are spread over the worlds in the résumé's order.
- A skill's place name is larger the more worlds mention it.
- For right-to-left scripts the whole page mirrors: panel on the right, rail on the left.

On a wide screen the panel stands over the left third of the picture. On a tablet held upright the world takes the upper part and the panel sets its title beside the text. On a phone the world takes the top half and the panel the bottom half.

With reduced motion, without scripts, or without canvas, the page is ordinary sections, one per level, each with a still picture of its world.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `story`, `contact` | Which parts of the résumé are shown. `story` is everything from `extras` except `outside`, which belongs to `about`. The order has no effect: depth is time. |
| `colors.dusk` | a six-digit hex colour | Sky, deep grounds and the rail |
| `colors.paper` | a six-digit hex colour | Panels, walls, the map, text on dark |
| `colors.object` | a six-digit hex colour | The one object that holds the next world |
| `colors.land` | a six-digit hex colour | Hills and plants |
| `colors.lamp` | a six-digit hex colour | The lit window, the tags on the way in, focus |
| `colors.ink` | a six-digit hex colour | Text on light |

All other tints are mixed from these six.

Fonts: Bricolage Grotesque, Literata and Azeret Mono (all SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Files

`model.js` turns the résumé into levels, `scenes.js` holds the drawings as data, `Still.jsx` draws them as SVG, `stage.js` runs the zoom on a canvas, `palette.js` mixes the colours.

## Not done yet

- On phones and in very low windows the names of project objects are read out and shown in the panel, but not written on the picture, and the signpost is blank: the links are in the panel and on the rail.
- The words of the design itself ("The valley", "Go in through the window") are English only.
- The brief asks for at most five levels and also for education on the last level before the seed. Skills are on that level too, because both belong to the map.
