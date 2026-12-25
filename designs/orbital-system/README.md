# Orbital System

A small star system seen from above. The person is the star, with their name on an arc around it, and each part of the résumé is a body on its own orbit. The page does not scroll: it zooms, until the visitor is standing on a planet and reading what is printed on its ground. Full brief: [102-orbital-system](../../briefs/102-orbital-system.md).

## What a visitor does

- Watches the bodies spread from a straight line onto their orbits while the name is written around the star.
- Scrolls down, pinches out, or drags up on a touch screen to fall toward whatever is under the pointer. Let go between two depths, the view settles on the nearer one.
- Presses a body to aim at it. The whole system then turns the other way, so that the body keeps its place. Its moons, ring segments, craters or rocks are named. A second press, or **Land**, goes down to the ground.
- On the ground, presses a moon to set it overhead and read its story. On the projects planet the ring stands across the sky, one segment for each project; on the education planet the craters lie on the ground.
- Goes from body to body with the buttons along the bottom, and back up with **Lift off**.

By keyboard: `Tab` goes through the bodies from the star outward, `Enter` lands, `Escape` lifts off, `+` and `-` zoom. An address can name a place: `#projects`, or `#experience/2` for the second moon.

## What it shows

| Body | Comes from | Missing when |
| :--- | :--- | :--- |
| The star | `basics.name`; the first sentence of `basics.summary` (else `label`) on the arc beneath. Inside it: `label`, place, `summary`, `extras.why`, `extras.how`, `extras.next` | the star is always there; it can be entered when any of these exist |
| Education, a small cratered planet | `education`, a crater each | there is none |
| Experience, a planet with moons | `work`, a moon each, the newest closest | there is none |
| Skills, a belt of rocks | `skills`, a clump for each area and a rock for each keyword, forty at most | there are none |
| Projects, a ringed planet | `projects`, a ring segment each | there are none |
| Outside work, a small planet | `extras.outside` with `interests`, and `extras.sideProject` | all are empty |
| Contact, a comet | `basics.email`, `basics.url`, `basics.profiles`, a strand of the tail each (six are drawn, all are listed) | all are empty |

- A planet's size follows the number of words written about it. The belt and the comet are not measured.
- Eight moons, craters or areas have a place of their own. Beyond nine, the rest share a ring of small dots that lists them in full.
- 120 words are printed at a time, then **Read on**.
- Missing sections leave no orbit: the others share the space evenly.
- A name too long for one arc takes a second, wider one. Names in scripts that join their letters, stack them or run right to left are set straight beneath the star.
- Nothing in the picture is an astronomical figure. The numbers shown are counts and years from the résumé.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `skills`, `projects`, `outside`, `contact` | Which bodies exist. Their order outward is fixed. |
| `pace` | `0` to `3` | How fast everything turns. `1` takes the innermost body round in forty seconds; `0` holds it still. |
| `colors.space`, `star`, `orbit`, `text` | a hex colour, `#rgb` or `#rrggbb` | The sky, the star and its name, the drawn lines, the text. |
| `colors.experience`, `projects`, `education`, `skills`, `outside`, `contact` | a hex colour | The body, and the ground when landed. The last four are mixed from the others when left out. Text on the ground takes `space` or `text`, whichever reads better. |

Fonts: Josefin Sans, Spectral and Azeret Mono, with Noto Naskh Arabic and Noto Serif Hebrew for those scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** orbits are circles, the bodies themselves are the buttons, and the comet's strands are links. On the ground the heading stands beside its text.
- **Tablet (820px):** the plane is tilted a little to use the height, with all the buttons in one row at the foot. On the ground one wide column.
- **Phone (390px):** the plane is tilted steeply so every orbit fits, the sentence is set on a rim below the system, and the buttons and the row of moons slide sideways.

## Without motion, without scripts

With reduced motion the orbits stand still, there is no opening, and the three depths cross-fade. Without scripts, or if the canvas fails, the page is a still diagram whose bodies link to the sections in full below it. Screen readers get the same sections beside the list of bodies.

## Not done yet

- The brief calls Experience the largest planet and also lets size follow the amount written. The second rule wins: when more is written about projects or life outside work, those planets are larger.
- The names on the comet's tail show from far out and when the comet is aimed at. From other bodies only the Contact button is in view.
- Outside work is a sixth body that the brief's table does not have. It gives `extras.outside`, `interests` and the side project a place.
- The brief asks for the words of a surface to stand along the horizon. The section's name does; the text itself is set straight on the ground, where it can be selected, scrolled and read by everyone.
- The section names and buttons are in English only.
- On short windows (under 650px high) the chosen moon is marked in its row and does not rise overhead.
