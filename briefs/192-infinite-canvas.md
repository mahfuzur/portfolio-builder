---
id: 192
slug: infinite-canvas
name: Infinite Canvas
family: spatial
origin: new
layout: canvas
navigation: zoom
motion: zoomcont
storytelling: clusters
complexity: 3
compute: medium
---

# Infinite Canvas

## Direction

All that this person has to say is written on one very large board, and the site is a view onto it. Fully pulled back, the board shows their name in the largest lettering at its centre, one sentence beneath, and around it six loose clusters with marker outlines and hand-drawn arrows running between them. Nothing waits behind a click. Reading simply means going closer: cluster titles give way to cards, cards to sentences, and beside some sentences are small handwritten notes that only resolve at the deepest level. Type is sized so that at every distance something is comfortable to read while the layer above it has faded to a watermark. The view opens close in on the sentence, then draws back to show the whole board.

## Visual identity

- **Palette:** board `#f7f6f2`, dot grid `#d8d6cf`, ink `#1f2328`, marker blue `#2f6fde`, marker red `#e5484d`, highlighter `#ffe066`.
- **Typefaces:** Onest for cards and titles, Caveat for marker notes and arrow labels.
- **Texture and imagery:** an off-white surface with a faint dot grid that thins as the view pulls back. Cluster outlines and arrows are wobbly SVG strokes with rounded ends. Cards are plain rectangles with a coloured top edge. Project sketches are boxes and arrows generated from the project's own parts.

## Layout and navigation

One flat plane with no pages. The name is at the centre and clusters sit at compass points around it. The wheel, a pinch, or the plus and minus keys change the scale about the pointer, and a double-click fits a cluster to the screen. Dragging pans, and a small map in the corner shows the whole board. On a 390px phone the view starts fitted to the name, pinch and drag work as expected, and a "next cluster" button flies along in order for anyone tired of pinching.

## Signature interaction

Three depths of reading: title, card, margin note. A note is a fifth the size of body text, an aside such as "I nearly turned this job down", found only by going right in. The visitor chooses how well they want to know the person, and the board never forces the deepest layer on anyone.

## Motion

Scale changes without steps or snapping. Layers cross-fade by scale, a cluster title thinning to a ghost as its cards reach reading size. A fit move takes 700ms, pulling out slightly before going in. The opening is the authored moment: two seconds drawing back from one sentence to the entire board.

## Storytelling

Sections are clusters, each with its own arrangement.

| Resume part | Appears as |
| :--- | :--- |
| About | The centre: name and sentence, a paragraph closer in, notes closer still |
| Experience | A row of cards to the east joined by arrows in date order |
| Projects | Cards to the south, each with a small generated boxes-and-arrows sketch |
| Skills | Words inside drawn loops to the west, with long arrows to the jobs that used them |
| Education | A small cluster of two or three cards to the north-west |
| Contact | A boxed cluster to the north-east, big enough to tap from the far view |

## Any person's content

Clusters lay themselves out in rows of four cards. Fifteen jobs make four rows; the cluster grows and pushes its neighbours outward, since the board has no edge. With many more, nothing is cut. A missing section is not drawn, nor are arrows to it, and the others keep their compass points. Long paragraphs make taller cards at a fixed width. A long name wraps to two lines and its size is solved to fit the far view. The board is words and lines, with no photo. For right-to-left scripts rows run the other way, arrowheads flip, and east and west swap. Non-Latin notes use a system face.

## Accessibility and fallback

The board is real text in document order: name, then each cluster. On a keyboard, Tab moves card to card and the view flies to whatever has focus. Screen readers get an ordinary outline and never need to change scale. With reduced motion fits are instant and the opening move is skipped. Corner controls measure 48px on a 390px phone. Without scripts the board prints as a single column.

## Not this

Not Worlds Within, which zooms into objects that hold whole scenes: this is one flat plane seen from nearer or further. Not Micro Poster, a still sheet read through a lens. Not Sticky Wall, whose coloured notes are peeled and regrouped by the visitor. It must never imitate a particular whiteboard application or its toolbar.
