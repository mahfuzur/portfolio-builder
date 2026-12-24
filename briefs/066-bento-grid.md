---
id: 066
slug: bento-grid
name: Bento Grid
family: screen
origin: draft
layout: bento
navigation: arrange
motion: morph
storytelling: tiles
complexity: 2
compute: light
---

# Bento Grid

## Direction

A tray of rounded tiles on a soft off-white ground, packed like the compartments of a lunch box: one wide, two square, one tall, several small. Each tile is a self-contained thing in its own pastel with its own tiny layout. The biggest says who this is, with the person's name, a sentence about them and a small drawn emblem. Others hold the current job, a project, a handful of skills, a city with its local time, a way to get in touch. None of it is fixed. Any tile can be picked up and dropped elsewhere while the grid shuffles to make room. Given a larger slot a tile fills out with more of its story; squeezed into a small one it shrinks to a title. The visitor decides what deserves space.

## Visual identity

- **Palette:** ground `#f4f2ee`, ink `#1a1a1a` for text and for the one dark tile, and four tile fills: butter `#ffe9a6`, mint `#c8ecd9`, lavender `#dcd4fb`, blush `#ffd3c7`.
- **Typefaces:** Bricolage Grotesque for tile titles and the name. Albert Sans for text inside tiles.
- **Texture and imagery:** flat fills with 28px corners and no shadow until a tile is lifted. Each tile has a line pictogram drawn in SVG. The location tile shows a dot on an abstract street grid, not a real map.

## Layout and navigation

A four-column grid with 16px gaps and tiles in four sizes: one by one, two by one, one by two and two by two. On a wide screen the tray fits in little more than one screen. Arranging is the navigation: drag a tile to a new slot and the others flow around it; a corner handle steps a tile through its sizes; "reset" restores the person's own layout. On a 390px phone the grid has two columns, a long press picks a tile up, and each tile also carries small move and resize buttons.

## Signature interaction

Size decides how much is told. Every tile has three depths of content: a title and pictogram when small, one line and the latest item when medium, the full list when large. A hiring manager can promote Experience to the biggest slot and shrink the rest. The arrangement is remembered in the browser for their next visit.

## Motion

When a tile changes size its rounded rectangle stretches to the new shape, the title glides to its new position and extra lines unfold from under it, while neighbours slide to their new slots in 250ms. The authored moment is the unpacking: all tiles begin as equal small squares and grow to their intended sizes, largest first.

## Storytelling

Parts become tiles, one or a few each, to be moved and resized.

| Resume part | Appears as |
| :--- | :--- |
| About | The largest tile: name, sentence and emblem; at full size, a paragraph |
| Experience | A tile showing the current role; enlarged, every role with its years |
| Projects | Up to three featured tiles, each with a pictogram; enlarged, a result line |
| Skills | A tile of rounded tags: five when small, all of them by area when large |
| Education | A small tile with qualification and school; enlarged, year and notes |
| Contact | The dark ink tile with links as round buttons, beside the location tile |

## Any person's content

The tray holds five to ten tiles. Only sections with content get one, and when a section is empty the grid repacks; if a gap remains, the last tile widens to close it. With many jobs the largest Experience tile lists six and "all roles" opens it across the full width. Further projects beyond three go into one "more work" tile. No photo is needed, since the emblem is drawn from initials. A long name keeps its tile at two columns or more and scales to the tile's width. Long paragraphs are cut at the tile's edge with "more". Right-to-left scripts fill the grid from the right; non-Latin titles keep their size in whatever face covers them.

## Accessibility and fallback

Dragging has a full keyboard equivalent: focus a tile, press Space to lift, arrows to move, Space to drop, plus and minus to resize, with each move announced to screen readers. Reading order stays fixed however tiles are arranged. With reduced motion tiles swap places instantly. Pastel fills all carry ink text at high contrast. At 390px buttons are 44px. Without scripts the person's layout shows as a static grid.

## Not this

The nearest relative, De Stijl Cells, has hard-edged cells fixed in place that open with a snap. Control Panel is a dashboard of charts and counters answering to filters, and Kanban Board moves cards between columns of time. Fake live widgets and tiles of vanity statistics do not belong.
