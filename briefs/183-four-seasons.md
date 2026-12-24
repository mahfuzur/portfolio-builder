---
id: 183
slug: four-seasons
name: Four Seasons
family: nature
origin: new
layout: scenes
navigation: scroll
motion: grow
storytelling: seasons
complexity: 2
compute: medium
---

# Four Seasons

## Direction

One hill, one tree, a far line of woods, and a sky that takes most of the screen. That view never changes position, and everything else about it does. The site opens in the first days of spring: branches carry tight buds, the grass is short and new, and the person's name stands in the pale sky to the left with one sentence beneath it. Scrolling turns the year. Buds open into leaf, the meadow rises and flowers, fruit swells and drops, the leaves colour and thin, and at last snow builds along every branch. There are four scenes, and each holds part of the resume in a column beside the tree, so a visitor reads a working life as a single year spent in one place.

## Visual identity

- **Palette:** sky wash `#cfe3ee`, spring green `#8dbb6a`, summer green `#3f7d4e`, autumn rust `#c8642d`, snow `#e8eef2`, bark and text `#3b2f2a`.
- **Typefaces:** Lora for the name and headings, Karla for reading text and small labels.
- **Texture and imagery:** flat cut shapes with no outlines and a dry gouache grain: leaves are single petal shapes, grass is rows of blades, the far woods one scalloped band. The tree's trunk and boughs are the same SVG in every season.

## Layout and navigation

Four full-screen scenes in order, moved through by scrolling. Each season stays pinned while its text column scrolls past the tree, then the next one grows in over the same hill. A marker of four small leaves at the right edge shows the season and jumps to one when clicked. On a 390px phone the hill and tree fill the top two fifths of the screen and stay there, while text scrolls beneath on a panel tinted with the season.

## Signature interaction

The tree keeps count. In summer one cluster of leaves grows for each job as its entry is read, so the crown is as full as the career is long: light and open after two jobs, heavy after twelve. Clicking a cluster returns to its job.

## Motion

Everything arrives by growing from where it is attached. Buds swell, leaves unroll from the stem outward, grass lengthens, fruit fattens, and snow thickens from a thin line. Nothing slides in from off screen. Its authored moment is the first leaf: on the first scroll one bud on the lowest bough opens alone before the others follow.

## Storytelling

Six resume parts are shared between four seasons.

| Resume part | Appears as |
| :--- | :--- |
| About | Early spring: a paragraph in the sky while the first buds open |
| Experience | Summer: a full crown, one cluster of leaves and one entry per job |
| Projects | Autumn: one fruit per project hanging in the tree, each opening its story |
| Skills | Autumn: drifts of fallen leaves on the grass, one drift per group |
| Education | Late spring: blossom, with each place of study named beside a flowering bough |
| Contact | Winter: bare boughs, snow, and a lit window on the far hill next to the links |

## Any person's content

The year is always complete. If projects and skills are both missing, autumn is a short passage of turning leaves with no text, and an empty Education lets early spring run on. The crown takes twelve clusters; with many more jobs, two share a cluster. The tree holds nine fruit and a basket at its foot lists the rest. The hill needs no photo of anyone. A long name wraps to three lines in the sky and steps down in size to stay clear of the crown. Long text keeps a season pinned for longer. For right-to-left scripts the scene mirrors, tree on the left and text on the right, and non-Latin scripts set in system faces.

## Accessibility and fallback

The landscape is hidden from screen readers and the four seasons are ordinary headed sections in order. Keyboard scrolling works as on any page and the leaf marker is four focusable buttons. With reduced motion each season appears fully grown as it is reached. At 390px the text panel keeps a 16px margin and the marker moves to the top. If scripts fail, the spring scene stays as a static header above the full text.

## Not this

Not Bonsai Growth, where the tree itself rises from a seedling and each period is a branch. Not Sky Hours, a single day dragged from dawn to night. Not Garden Beds, a plan of plots watered by holding. It must never become four stock backgrounds behind text, and the tree must never move.
