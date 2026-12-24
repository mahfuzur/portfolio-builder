---
id: 005
slug: worlds-within
name: Worlds Within
family: spatial
origin: draft
layout: nested
navigation: zoom
motion: zoomcont
storytelling: levels
complexity: 3
compute: medium
---

# Worlds Within

## Direction

Every world here has a smaller one sitting inside it. The first screen is a wide valley at dusk made of flat cut-paper shapes, with the person's name set across the sky and one sentence resting on the ridge. Halfway down the slope stands a house with a single lit window. Scroll, and the view travels toward that window without ever cutting: the window fills the screen and turns out to be a room; on the room's table is a wooden box; inside the box lies a folded map; on the map is one marked dot, and the dot is a seed. Five worlds, each held by an object in the one before. Deeper is earlier, so the valley is today and the seed is where the person began. A thin scale bar in the corner counts down from kilometres to millimetres.

## Visual identity

- **Palette:** dusk indigo `#1d2440` for sky and deep grounds, paper cream `#f4ecd8` for walls and text on dark, terracotta `#c8553d` for the one object that holds the next world, moss `#5f7a4a` for land, lamp yellow `#f2c14e` for the lit window and focus, ink `#14161f` for text on light.
- **Typefaces:** Bricolage Grotesque for the name and level titles, Literata for reading text, Azeret Mono for the scale bar.
- **Texture and imagery:** cut-paper layers with a soft shadow between them and a little paper grain. Each world is drawn one step plainer than the last, so the seed is almost a diagram.

## Layout and navigation

One pinned screen that never moves sideways or down: scrolling or pinching changes scale only. Each level has a text panel in the left third on a wide screen. A rail on the right edge shows five dots, one per level, and choosing a dot runs the same zoom faster. On a 390px phone the world takes the top half, the panel the bottom half, and the rail becomes a row of 44px dots.

## Signature interaction

Zooming into the one terracotta thing. In every world exactly one object is that colour, and it warms to yellow when the pointer nears it. At the seed, one more zoom opens it and the view arrives back above the valley: the inside of the seed is the valley's sky. The visitor learns that a beginning and a present are one place at two sizes.

## Motion

A single continuous change of scale. The next world is already drawn, tiny, inside its object, and it grows while the outer world slides off all four edges; there are no cuts, turns or fades to black. The authored moment is passing through the lit window, when its frame leaves the screen on every side at once.

## Storytelling

Depth stands for time, newest outermost.

| Resume part | Appears as |
| :--- | :--- |
| About | the valley: name in the sky, sentence on the ridge, a paragraph in the panel |
| Experience | one level per period, each job a labelled feature of that world, such as a house or a shelf |
| Projects | small objects placed in the level of the job they belong to, opened in the panel |
| Skills | the map level, where skills are place names sized by how many levels used them |
| Education | the last level before the seed, drawn simplest of all |
| Contact | signposts at the valley's edge, repeated on the rail at every level |

## Any person's content

Jobs are grouped into at most five levels. One job gives three: now, that job, the beginning. With many jobs, fifteen say, they are grouped by period so no world holds more than four features, and the rest are listed in the panel. A missing section removes its objects. No photo is used; nothing portrays the person. A long name wraps to two lines across the sky and scales down, and long paragraphs scroll inside the panel without moving the zoom. For right-to-left scripts the panel moves to the right third and the rail to the left.

## Accessibility and fallback

Underneath, the page is five ordinary sections in order, each with a heading such as "Level 2 of 5" and a still picture of its world. That is what reduced motion shows. Screen readers get the headings and text; the scenes are marked decorative. From the keyboard, arrow keys or Page Down step one level, Tab reaches the object and the panel links. At 390px nothing scrolls sideways.

## Not this

Infinite Canvas zooms too, but across one flat board where everything is visible at once; here each world hides the next inside a single object. Microscope looks closer at one sample through a round eyepiece, and Dream Doors passes from sky to sky with no change of scale. Scale is the only trick: no bending streets, no turning corridors.
