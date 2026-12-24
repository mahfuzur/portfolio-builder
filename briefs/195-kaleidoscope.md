---
id: 195
slug: kaleidoscope
name: Kaleidoscope
family: spatial
origin: new
layout: radial
navigation: knob
motion: morph
storytelling: patterns
complexity: 2
compute: medium
---

# Kaleidoscope

## Direction

Look down a tube at a bright six-sided pattern of coloured glass, mirrored about its centre, and in the middle of it a calm round window of paper with the person's name and one sentence. The pattern belongs to them: the letters of their name decide the shapes, sizes and order of the glass pieces, so no two people get the same one. A milled collar runs round the outside of the view. Turn the collar and the pieces tumble and re-form as they would in the hand, and every sixth of a turn carries the visitor into another section, where the symmetry itself changes, from six mirrors to eight, to twelve, down to three, and the colours shift with it. The words stay level in the centre throughout.

## Visual identity

- **Palette:** tube black `#121016`, paper window `#f6f2ea`, ink `#1c1a20`, ruby `#c2324b`, sapphire `#2757c9`, amber `#f0a830`. Section palettes are rotations and tints of the three glass colours.
- **Typefaces:** Josefin Sans for the name, section names and collar engraving, Crimson Pro for text in the window.
- **Texture and imagery:** glass pieces are flat translucent polygons, discs and slivers that brighten where they overlap. One wedge is drawn and reflected by a shader or by clipped canvas copies. The collar is dark metal with fine ridges and a single index mark.

## Layout and navigation

The page is a circle. The view takes four fifths of the shorter screen side, the collar rings it with six engraved section names, and a paper window two fifths as wide sits at the centre. The collar is the knob: drag round it, use the wheel over it, or press the arrow keys. One full turn passes all sections, and small clicks within a section step through its entries. On a 390px phone the circle spans the width, text moves below it, and the collar is turned along its lower arc or by a sideways swipe.

## Signature interaction

A pattern made from a name. Each character picks a piece by its code point: one of seven shapes, a size and a shift of hue. The piece belonging to the entry on show is outlined in every mirror, so each job can be found as one piece of glass.

## Motion

Pieces slide and rotate beneath the mirrors as the collar turns and are still otherwise. Across a section boundary the wedges widen or narrow over twenty degrees of turn, so one symmetry reshapes into the next while colours blend. Only the opening is authored: a single wedge unfolds into six like a fan.

## Storytelling

Sections differ by how many mirrors they use.

| Resume part | Appears as |
| :--- | :--- |
| About | Six mirrors in warm colour; the window holds a short paragraph |
| Experience | Eight mirrors; each job is one piece, and each click of the collar shows the next |
| Projects | Twelve mirrors, the busiest pattern, with one entry per project |
| Skills | Ten mirrors; skill groups arrive one per click as short lists |
| Education | Four mirrors, the plainest pattern, with places and years |
| Contact | Three mirrors and the most open glass; the links sit in the window |

## Any person's content

A section has eight stops at most; with many jobs the oldest share a last stop that lists titles only. The window takes about sixty words, and a long paragraph continues on the next stop. A missing section loses its arc, and those left divide the turn equally. A long name steps down in size and wraps to three lines. The pattern stands where a photo might. Because pieces are chosen by code point, a non-Latin name seeds a pattern in the same way as any other. For right-to-left scripts sections run anticlockwise round the collar.

## Accessibility and fallback

The collar is a slider whose value is spoken as a section and an entry. On a keyboard the arrows step entries, and Page Up and Page Down change section. Screen readers get all sections as headed text. Under reduced motion each stop is a still pattern and changes by cross-fade. The swipe strip under the circle is 56px tall on a 390px phone. Without canvas a static six-fold SVG heads a plain page.

## Not this

Data Viz is a radial chart whose shapes encode years and counts, and this pattern measures nothing. Radio Dial is a set tuned through static to find stations. Tile Mosaic is a square wall whose tiles turn in place. It must never spin by itself, and beyond the six collar names no words are ever set on a curve.
