---
id: 101
slug: jigsaw
name: Jigsaw
family: game
origin: new
layout: canvas
navigation: assemble
motion: snap
storytelling: pieces
complexity: 3
compute: medium
---

# Jigsaw

## Direction

Looking straight down at an oak table covered in loose die-cut puzzle pieces lying at odd angles. In the middle a small block of about twelve pieces is already joined: it shows the person's name in drawn lettering and one sentence about them, the corner somebody started from. Everything else waits to be put together. Pieces lie in loose clusters, one cluster for each section, and each cluster has its own tint on the cut edge so it is clear which pieces belong with which. Drag a piece near its neighbour and it clicks in. As a cluster fills, a flat illustrated picture and the words printed over it come together across the joins. The box lid, propped at the table's edge, shows the finished picture small and doubles as the map.

## Visual identity

- **Palette:** table oak `#b98f5e`, piece face cream `#f6efdc`, printed ink `#2a2826`, coral `#dd6146`, teal `#2c7c84`, mustard `#e0ae36`.
- **Typefaces:** Fraunces for the name and cluster headings, Nunito for text printed on the pieces, Patrick Hand for notes on the box lid.
- **Texture and imagery:** knobs and sockets are generated curves, different on every edge. Loose pieces cast a soft shadow. Pictures are three-colour vector scenes chosen from a built-in set: a desk, a row of houses, a hillside, a shelf.

## Layout and navigation

The table is a plane about two and a half screens wide and two tall. Dragging bare wood pans it; tapping a region of the lid jumps there. On a 390px phone pieces are at least 56px, clusters are cut into six pieces instead of twelve, and dragging is replaced by two taps: one on a piece, one on the gap. The lid becomes a row of section chips along the bottom.

## Signature interaction

Fitting pieces. A piece dropped within 14px of a true neighbour joins it, and joined pieces move as one. When a cluster is complete its seams thin to hairlines, the text becomes selectable and the matching part of the lid picture colours in. The visitor builds up the person in any order. Every cluster carries a "finish this" button for anyone who would rather read than assemble.

## Motion

Loose pieces follow the pointer exactly. On release near a fit, the piece jumps the last few pixels and turns to true in 80 milliseconds, overshooting by a single pixel as it seats. The authored moment comes on load, when the final piece of the starter block drops in and completes the name.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The starter block in the centre; four more pieces add a paragraph |
| Experience | A cluster in which each job is a row of two pieces: role and place, then what was done |
| Projects | Four-piece mini puzzles, each with its own small picture |
| Skills | The straight-edged border pieces of the whole puzzle, one skill on each |
| Education | A corner cluster with three pieces for each qualification |
| Contact | A printed label on the side of the box lid, readable from the start |

## Any person's content

The Experience cluster shows the five most recent jobs; with many more, say fifteen, older ones arrive as a second cluster that is already assembled. One job is a single row of two pieces. Six projects are laid out and the rest are listed on the lid. The border takes 24 skills. A missing section is simply never cut, and the lid picture is recomposed without it. No photo is needed because every picture is a drawn motif. A long name enlarges the starter block from twelve pieces to twenty before the lettering drops below 28px. A piece holds 30 words; longer text flows across more pieces, then continues in a plain panel. In right-to-left scripts rows assemble from the top right, and pieces are sized from measured text in any script.

## Accessibility and fallback

All text sits in the page as headed sections whether or not anything is assembled, so screen readers never wait for the puzzle. By keyboard, Tab moves between loose pieces and Enter seats the focused piece in its place; "finish this" and "finish all" are ordinary buttons. With reduced motion pieces are placed without the seating jump. The 390px phone layout uses two taps. Without scripts the page shows the finished picture as one column of completed clusters.

## Not this

Not Kintsugi, where the fragments of one bowl are fitted and the gold seams are the story; here the pieces carry the content and the seams fade. Not Sticky Wall, whose notes can be put anywhere: each piece has exactly one place. Unlike Tile Mosaic nothing rearranges itself. It must never time the visitor, keep score, or hold contact details back until the puzzle is done.
