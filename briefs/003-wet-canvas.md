---
id: 003
slug: wet-canvas
name: Wet Canvas
family: craft
origin: built
layout: scenes
navigation: draw
motion: fluid
storytelling: paintings
complexity: 3
compute: heavy
---

# Wet Canvas

## Direction

You arrive in front of a stretched canvas while the paint is still moving. Broad strokes of deep blue go down first, then a band of ochre ground, then one red gesture rising out of it, and the person's name appears because it was masked off beforehand: the letters are bare primed canvas that the pigment flows around and never enters. Strips of masking tape hold a quiet corner where one sentence about the person sits in a book serif. Move the pointer and it is a loaded brush carrying two tones, pushing wet colour that keeps creeping and dripping for a moment after you stop. Further down, the page is a gallery walk: a long mural, studies in progress, small framed works, and finally the visitor's own painting hung as the last piece.

## Visual identity

- **Palette:** primed canvas `#f2f3ef` as ground and lettering, ink `#15202b` for text, Prussian blue `#12304f` as the dominant pigment, vermilion `#d23a1c` for the single gesture and for links, Naples yellow `#f1c65f` for light and ground, celadon `#c3d6ce` for cool washes and wall labels.
- **Typefaces:** Gloock for the name and titles, heavy enough to survive as a mask in paint. Sorts Mill Goudy for wall text.
- **Texture and imagery:** canvas weave shows through thin paint. Pigment is simulated in a shader, so thick passages hold ridges. Every picture is a list of brush strokes replayed by the engine.

## Layout and navigation

The hero is a full-screen scene, and the gallery beyond it is a sequence of scenes: one wall each, a painting with a printed label beside it. The mural is a single wide picture seen a chapter at a time. Brush swatches and a repaint button sit at the hero's edge. On a 390px phone the picture stops above the text, mural chapters become separate upright canvases, and the brush must be tapped first so a thumb can still scroll.

## Signature interaction

Painting into a picture that is not dry. The visitor chooses one of four brushes, each loaded with a pair of pigments, and drags through the hero. Colour is pushed, mixed and left to drip, yet the name stays clean because the mask holds. Whatever they made hangs framed at the foot of the page as the final work.

## Motion

Paint behaves as liquid: strokes spread at their edges, heavy loads run downward, and the surface takes about two seconds to settle. Each gallery painting is laid in from first stroke to last once in view, or finished at once for a fast scroller. The authored moment is the opening, where blue is dragged straight across the lettering and the name is left standing.

## Storytelling

Each resume part is a painting with a label.

| Resume part | Appears as |
| :--- | :--- |
| About | The hero canvas, then a pencil study painted over while the reader stays |
| Experience | One long landscape mural, a scene per job, with a small boat keeping pace |
| Projects | Small abstract studies hung in a row, each with a title card |
| Skills | A pigment chart of labelled swatches grouped by family |
| Education | The first scene of the mural, where the river starts |
| Contact | The last wall, beside the visitor's own canvas, links on its label |

## Any person's content

The mural is as many scenes wide as there are jobs, and its final scene is always the present. Each scene takes a landscape motif from a set of ten (hills, terraced town, bridge, harbour, field), chosen by a tag on the job or by a hash of its title. Beyond eight jobs the earliest merge into one "early years" scene. Small works are generated: the project title seeds stroke count, direction and pigments, and someone with many projects gets nine on the wall and a text list under them. A long name splits over two lines and shrinks to fit; long paragraphs sit on wall labels, never over paint. No photo is needed. A missing section removes its wall. Right-to-left and non-Latin names are masked in a Noto Serif face and the mural reads from the right.

## Accessibility and fallback

Name, labels and accounts are ordinary text; each canvas has a one-line description for screen readers. With reduced motion every painting is shown finished and dry. Where the fluid shader cannot run, the same stroke lists are drawn once on a 2D canvas. Brushes and the repaint button are reachable by keyboard. At 390px painting is opt-in and controls are 44px.

## Not this

Blackboard gives the visitor dry chalk that can be erased; here nothing erases, it only mixes. Graffiti Wall is a spray can on a wall you pan along. The failure to avoid is a paint-splash background sitting behind an ordinary page.
