---
id: 176
slug: tile-mosaic
name: Tile Mosaic
family: craft
origin: new
layout: grid
navigation: open
motion: morph
storytelling: tiles
complexity: 2
compute: light
---

# Tile Mosaic

## Direction

A wall of small glazed tiles fills the screen edge to edge, set in a strict square grid with pale grout between them. Every tile is the same simple thing: a square carrying two quarter-circle arcs in a second glaze. Turned different ways, those identical tiles make stars, waves, scales and braids, and that is the whole idea of the design. In the middle of the opening wall a field of plain cream tiles carries the person's name in fired blue lettering with one sentence beneath it, and six medallions of patterned tiles sit around it, each captioned with a section name. Choosing a medallion sends a turn rippling across the wall until the entire surface has become that section's pattern, with a larger plain field cleared for reading.

## Visual identity

- **Palette:** grout `#d9d2c3`, plain cream glaze `#f4efe4`, cobalt `#1f4e8c`, turquoise `#2a9d8f`, saffron `#e0a82e`, lettering and text ink `#1c2530`.
- **Typefaces:** Marcellus in spaced capitals for the name and titles, like lettering fired onto tile. Figtree for reading text.
- **Texture and imagery:** each tile is an SVG square with an uneven glaze (an off-centre highlight, a darker edge) and a tilt of under one degree, so the wall looks set by hand. All six patterns come from the turn and colour of one arc tile.

## Layout and navigation

On a wide screen the wall is 16 tiles across at about 80px. The name field is 8 by 4 tiles in the centre, with three medallions of 3 by 3 tiles on each side, each captioned. Clicking a medallion opens its section in place: the field grows to 10 by 6 tiles and the other medallions shrink to caption tiles along the top row. The name tile at top left returns to the opening wall. On a 390px phone the wall is 6 tiles across, the medallions sit in two rows of three, and an opened field takes the full width with a band of pattern above and below.

## Signature interaction

The wall re-tessellates. Every tile turns a quarter or a half turn where it sits and swaps glaze, and a different pattern appears from the same pieces. One unit, turned differently, makes six walls. Tapping a border tile turns it a quarter and breaks the pattern there until the section changes.

## Motion

Tiles rotate over 400ms while their glaze cross-fades, starting at the chosen medallion and spreading outward ring by ring, 40ms apart. Halfway, the wall belongs to neither pattern. The authored moment is the first load: a plain cream wall whose arcs turn into the opening pattern outward from the name. Nothing loops.

## Storytelling

Each section is a pattern that frames a plain reading field.

| Resume part | Appears as |
| :--- | :--- |
| About | A cobalt star pattern around a short paragraph |
| Experience | A wave pattern; each job is a row in the field, divided by narrow border tiles |
| Projects | A scale pattern; each project is a four-tile plaque that opens to its story |
| Skills | A braid pattern; each skill is one lettered tile, in rows by area |
| Education | A checker in two glazes; places and years as rows, set like the jobs |
| Contact | Saffron rings; each link is a wide lettered tile big enough for a thumb |

## Any person's content

No photo goes on the wall. The field is measured in whole tiles and grows downward a row at a time for long paragraphs. A long name wraps to three lines and steps down in size before the field widens. The Experience field shows six jobs; when there are many, an "earlier" tile at its foot sets the rest into the same field, and Projects does the same at eight plaques. A missing section has no medallion, and the others re-centre around the name. Right-to-left and non-Latin scripts use a system face in the same ink with the field aligned right; the patterns are symmetric, so nothing else mirrors.

## Accessibility and fallback

Medallions and caption tiles are buttons in reading order with a 3px saffron focus ring; Enter opens and Escape returns, so the wall works from a keyboard. Section text is ordinary headings and paragraphs in the page before any script runs, and the tile layer is hidden from screen readers. Under reduced motion the pattern changes in one cut. At 390px nothing scrolls sideways and caption tiles are at least 48px.

## Not this

Not De Stijl Cells, where rectangles change size and black lines slide to rebalance: here no cell changes size or place, only its turn and glaze. Not Bento Grid, whose rounded tiles of mixed sizes are rearranged by the visitor. Not Kaleidoscope, which mirrors a pattern around a centre. It must never be a photograph of tiles behind an ordinary page.
