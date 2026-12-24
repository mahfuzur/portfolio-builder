---
id: 169
slug: cross-stitch
name: Cross-Stitch
family: craft
origin: new
layout: grid
navigation: hover
motion: weave
storytelling: motifs
complexity: 2
compute: light
---

# Cross-Stitch

## Direction

A sampler is the piece of linen on which a stitcher once practised: an alphabet, a border, a house, a tree, a date and a name, all made of tiny crosses. This one is unfinished. A repeating border is complete, and the person's name is already worked in red capitals near the top with a short sentence set on a paper tag pinned under it. Everything else is only charted, faint grey crosses where the thread will go. Each charted picture is a motif for something in the person's life. Rest the pointer on one and it is stitched while you watch, cross after cross, colour by colour, and a card of plain readable text is pinned next to it. Motifs stay stitched, so the sampler fills up.

## Visual identity

- **Palette:** linen `#e7dec9`, thread red `#b2262b`, thread indigo `#2c3e72`, thread moss `#5e7a39`, thread gold `#c8942a`, text brown `#3a2c22`.
- **Typefaces:** Cardo for the text on pinned cards, Cabin for small labels and dates. Stitched letters are not a font: they are drawn from a seven-row bitmap alphabet as individual crosses.
- **Texture and imagery:** an even-weave ground of fine warp and weft lines. Every cross is two short diagonal strokes with a slight sheen on the upper one. Twenty motifs are supplied as small bitmaps: house, tree, key, bird, book, boat and others.

## Layout and navigation

The sampler is a strict grid. A band for the name, then rows of square motif cells, each 31 crosses wide, six to a row on a wide screen, with thin stitched dividers between the sections. Hovering a cell stitches its motif and pins its card over the neighbouring cells; moving on leaves the stitching but takes the card away. Focus does the same. On a 390px phone there are two cells to a row, a tap takes the place of hover, and the card opens beneath the tapped row at full width.

## Signature interaction

Watching thread arrive. Stitching follows the order a person would work: all the half-crosses of one colour along a row, then back again to complete them, then the next colour. Leave partway and it stays half done, a loose end hanging from the last cross.

## Motion

Thread is the only thing that moves. Crosses appear one diagonal at a time in working order. Cards are simply present or absent. The authored moment is the opening, when the last few letters of the name are stitched and a needle is left parked in the linen beside it.

## Storytelling

Each item is a small motif with its words on a pinned card.

| Resume part | Appears as |
| :--- | :--- |
| About | the name band and its paper tag, with a house motif that opens a personal note |
| Experience | a row of building motifs, one per job, with the years stitched beneath each |
| Projects | a row of object motifs such as a boat, key or lamp, one for each project |
| Skills | the alphabet band, where each stitched letter lists the skills that begin with it |
| Education | book motifs, one per course, each dated in small stitched numerals |
| Contact | the bottom corner where a stitcher signs, with initials and links |

## Any person's content

Motifs are assigned by a hash of the item's title and are emblems, not illustrations of the work. Rows wrap, so one job is a single cell and many jobs fill two or three rows; past eighteen cells in a section the last cell is a basket motif that lists the remainder. A missing section loses its rows and its divider. No photo or portrait is stitched. The stitched name holds eighteen capitals per line and wraps to three lines for a long name. Because the bitmap alphabet is Latin only, a name in a non-Latin script is printed on a sewn-on fabric label instead, and the skills band becomes a plain list. Right-to-left scripts fill rows from the right and pin cards toward the left.

## Accessibility and fallback

With reduced motion a motif appears fully stitched at once. Every cell is a focusable button showing its card on focus, so the keyboard moves cell to cell with Tab or arrow keys. Screen readers get the card text and the item's title, never a count of crosses. At 390px cells are 170px wide and tapped. Without scripts the cards print as a list under a finished border.

## Not this

Not Loom Tapestry, cloth that grows row by row as the page scrolls; this is one fixed sheet filled in by pointing. Not Patchwork Quilt, fabric patches opened along a seam, and not Eight-Bit Arcade, which uses square pixels for a game. It must never set body text in stitches.
