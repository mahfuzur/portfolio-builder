# Neon Megacity

One tower in a wet city at night, read from the roof to the pavement. Every part of the résumé is a level, and its text is on signs bolted to the wall. Full brief: [091-neon-megacity](../../briefs/091-neon-megacity.md).

## What a visitor does

- **Watches the roof sign strike.** The letters of the name catch one after another. One of them stutters before it holds.
- **Scrolls down the tower.** The far skyline, the middle towers, the cables and the signs move at four different rates. As a level arrives, its name strikes and the boards under it light in order. Each throws its colour on the wet wall, with a smear below it where the water runs.
- **Sees the signal slip.** At each change of level the picture breaks into slices for 120 milliseconds, colours part and rejoin, and it is steady again.
- **Uses the lift panel** on the left: the storey being passed, and a link to every level. A jump past several levels breaks the signal once, on arrival.
- **Unfolds the lower floors** when there are many jobs.

## What it shows

| Level | Comes from | Not there when |
| :--- | :--- | :--- |
| Rooftop | `basics.name`; on the small board `label`, `location` and the first sentence of `summary`; on the long board the rest of `summary` and `extras.why`; then `extras.how`, `outside` (or `interests`) and `next` | the name is always there |
| Experience, at the skybridge | `work`, newest highest, the years on a sign of their own | there are no jobs |
| Projects, the arcade | `projects`, then `extras.sideProject`; ten shapes of shop sign | there are none |
| Skills, the market | `skills`: a stall for each group, a hanging sign for each keyword | there are none |
| Education, the old streets | `education`: a painted sign over a door | there is none |
| Contact, on the pavement | `basics.email`, `url`, `profiles`, in a lit call box | all are empty |

- **More than eight jobs** wait behind a sign that unfolds them, and so do shops after the twelfth. A single one left over is simply shown.
- **Skills without any keywords** become the signs of one stall.
- **The number of storeys** is made from how much the résumé holds. It says nothing about the person.
- **The far signs** wear short words from the résumé (keywords, group names, job titles) or plain shapes. No brand, slogan or place is written anywhere.
- **A long name** takes two lines on a desktop and up to three on narrower screens, in single tubes instead of outlined letters.
- **A name in a right-to-left script** mirrors the tower to the right edge. Scripts whose letters join light a word at a time.

`basics.image` is not used: the city has no photographs.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which levels are built. Their order is the order of the tower and does not change. Without `about` the roof keeps the name, `label` and `location`. |
| `colors.first` | a six-digit hex colour | The first light: the name, Projects, and every second or third sign. |
| `colors.second` | a six-digit hex colour | The second light: Experience, Skills, the counter and the call box. Keep it pale enough for black to stand on. |
| `rain` | 0 to 1 | How much rain falls. `0` stops it. A phone gets half. |
| `glitch` | `true` or `false` | Whether the signal slips between levels. |
| `cityWords` | `true` or `false` | Whether the far signs wear words from the résumé. |

Fonts: Chakra Petch for signs, Exo 2 for reading, and Noto Sans faces for Greek, Cyrillic, Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (from 1100px):** the tower takes about 70% of the width and the city the rest. Years hang off the corner of the tower, shops stand two across.
- **Tablet:** the lift panel is a narrow strip of storey numbers, and the name is on two lines.
- **Phone:** three layers (no cables), boards the full width, years on top of their board, one shop across, and the lift panel along the bottom.

## When something is missing

With reduced motion there is no rain, no glitch and no strike: every sign is lit and the city stands still behind the tower. Without scripts or WebGL 2 the signs stay lit on a plain wall in front of a drawn skyline. A computer that draws the picture slowly gets it at a lower resolution.

## Files

`model.js` turns the résumé into levels. `useTower.js` follows the scroll: it lights signs, counts storeys and calls the glitch. `scene.js` runs the picture behind, `shaders.js` lights the wall, the pavement and the rain, and `city.js` paints the towers. `parts.jsx` holds the lettering and the drawings.

## Not done yet

- Level names and small labels ("How I work", "now") are in English for every résumé.
- Chinese, Japanese and Korean text uses the visitor's own typeface, with the same glow. Their Noto faces come in about a hundred files each, too many to add to every site.
- In a glitch each line of text slips as a whole. Only the picture behind is cut through at the slice.
- The brief keeps magenta and yellow lettering to 32px and up. Smaller text on signs is near white, with only a tint of the sign's colour.
