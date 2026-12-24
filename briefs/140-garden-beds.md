---
id: 140
slug: garden-beds
name: Garden Beds
family: science
origin: new
layout: bento
navigation: hold
motion: grow
storytelling: beds
complexity: 2
compute: light
---

# Garden Beds

## Direction

Somebody has drawn a plan of their kitchen garden from above, in coloured pencil on squared paper: timber-edged beds of different sizes, gravel paths between them, a greenhouse in one corner and a shed in another. A painted sign by the gate has the person's name on it, and under it one sentence about them. In early spring the beds are bare soil with a row of wooden markers, each lettered with a job, a project or a skill, so everything can be read at once. The pointer is a watering can. Hold it over a bed and water falls, and for as long as it is held the plants come up: seed leaves, then rosettes, then flowers, then fruit. Let go and they stay as they are. A garden somebody has watered all over is a finished page.

## Visual identity

- **Palette:** paths and paper `#e9dfc9`, soil `#5b4636`, leaf green `#5f9a4a`, deep leaf and text `#2f5d3a`, tomato red `#d9503f`, marigold `#f0b23e`.
- **Typefaces:** Gochi Hand for plant markers and the gate sign. Bitter for the text that opens beside each row.
- **Texture and imagery:** everything is seen from straight above and drawn in code: scalloped circles for cabbages, feathery tufts for carrots, crossed canes for beans, dots for fruit. Pencil outlines wobble slightly.

## Layout and navigation

The plot is a rectangle divided into beds of unequal size that pack together with paths between, the largest for experience. It fits a wide screen without scrolling. Pressing and holding on a bed is the main act, and a bed's text opens row by row as its plants mature. A single click on a marker opens that row at once for anyone in a hurry. On a 390px phone the beds stack in one column, small ones two abreast, a long press waters, and each bed also has a plain "grow" button.

## Signature interaction

Hold the can and a row fills. In the experience bed every row is a job with one plant for each year it lasted, so a long row and a short row mean what they look like. Half-grown beds show where the visitor has not yet looked.

## Motion

Growth runs only while the hold lasts: four stages across about two and a half seconds, with plants in a row rising one after another from the gate end. Leaves widen from the centre and colour arrives last. The authored moment is the first fruit, when a full row turns from green to red and its text opens. Released plants stop where they are.

## Storytelling

Each bed is one part of the resume, planted with a crop that suits it.

| Resume part | Appears as |
| :--- | :--- |
| About | the gate and its painted sign, with the person's own paragraph on a note pinned there |
| Experience | the large vegetable bed: one row per job, one plant per year of it |
| Projects | the fruit bed, a bush for each project whose fruit is the result |
| Skills | the herb bed, small clumps with a marker each, planted in groups |
| Education | the greenhouse, where seed trays hold each qualification |
| Contact | the shed, with the person's links chalked on its door |

## Any person's content

A bed takes eight rows. Fifteen jobs split experience into a north and a south bed and the plot repacks. One job is a single long row down the middle. The herb bed holds thirty clumps, and when there are many more a second herb bed is dug. With no projects the fruit bed is absent and its neighbours widen; the smallest plot is a gate, one bed and the shed. No photo is used, only the sign. A long name widens the sign across the top of the plot, and markers wrap to two lines of fourteen characters with the full text beside the row. For right-to-left scripts the plot is mirrored, so the gate is at the top right and rows read from the right.

## Accessibility and fallback

Each bed is a button and a headed region whose text is in the page from the start, so screen readers never wait for anything to grow. From the keyboard, holding Space waters and Enter grows a bed fully in one press. With reduced motion the garden is shown fully grown with every row open. At 390px "grow" buttons are 44px. Scripts off, the plan is a static drawing above the text.

## Not this

Bento Grid shares the packed rectangles, but its rounded tiles are rearranged and expanded, not grown. Four Seasons is one landscape that changes in full-screen scenes as the page scrolls, and Herbarium keeps its plants dead and pressed. This is not a farming game: no coins, no timers, no wilting, nothing to harvest or lose.
