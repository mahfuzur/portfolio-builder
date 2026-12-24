---
id: 171
slug: stained-glass
name: Stained Glass
family: craft
origin: new
layout: bento
navigation: light
motion: lightsweep
storytelling: panes
complexity: 2
compute: medium
---

# Stained Glass

## Direction

It is night inside a stone room and the only feature is a tall leaded window, nearly black. Its panes are different sizes, a broad one across the top, a tall one at the left, smaller ones beside it, all held in lead. The pointer is a lamp carried along the outside of the glass. Wherever it goes, colour floods through: ruby, cobalt, amber and green borders light up around a pale central panel in each pane, the painted lettering on that panel becomes clear, and a blurred patch of the same colours falls on the flagstones below. The top pane carries the person's name and one sentence about them, and it is lit when the page opens. Titles on the other panes can be made out dimly even in the dark; their stories need the light.

## Visual identity

- **Palette:** stone night `#14121a`, pale inscription glass `#efe6cc`, ruby `#b01f33`, cobalt `#1f4fa3`, amber `#e0a526`, glass green `#2f8a5b`.
- **Typefaces:** Almendra for pane titles and the name, Source Serif 4 for the inscriptions.
- **Texture and imagery:** each pane is a pale rectangle of text inside a border of small coloured pieces in simple shapes: diamonds, leaves, quarter circles. Lead lines are 6px dark strokes with soldered dots at the joints. The floor is a few large flagstones drawn in perspective.

## Layout and navigation

The window is a bento of six unequal panes inside one arched stone frame, with the strip of floor beneath. Light is the control: panes brighten by distance from the pointer, the nearest fully, its neighbours partly. Clicking a pane fixes a light behind it so it stays lit while the lamp moves on. On a 390px phone the panes stack in a single lancet, a dragged finger is the lamp, a tap fixes the light, and the floor patch shows under the lit pane as a band of colour.

## Signature interaction

Colour on the floor. Each lit pane throws its own stretched patch onto the stones, and the patches slide as the lamp moves, as sunlight does through a real window. Fix several panes and the floor becomes a carpet of overlapping colour.

## Motion

Light moves and the glass does not. A soft-edged beam follows the pointer with a slight lag and the floor patches lengthen or shorten with its height. The authored moment is dawn at first load: one slanting beam travels across the whole window from left to right, waking each pane for an instant, and comes to rest on the name.

## Storytelling

Each pane is a painted inscription framed in its own colour.

| Resume part | Appears as |
| :--- | :--- |
| About | the broad top pane in amber, with the name, a sentence and a short note |
| Experience | the tall left pane in cobalt, jobs listed down it, each under a small painted date |
| Projects | two ruby panes at the right, each project a titled paragraph on the pale glass |
| Skills | a green pane whose border pieces each carry one skill group in small capitals |
| Education | a narrow cobalt pane at the foot, one line for each course and year |
| Contact | the small round pane at the top of the arch, with the person's links |

## Any person's content

Text is always dark paint on the pale panel, never on coloured glass, so it keeps its contrast when lit. Pane sizes are set by content: one job makes the tall pane short and the ruby panes take the room, while many jobs lengthen the whole window, and past ten the earlier ones are painted as single lines. A pane whose section is empty or missing is replaced by plain diamond glazing with no title. No photo is used. A long name wraps to two lines across the top pane. Right-to-left scripts mirror the arrangement, and non-Latin text is set in Noto Serif.

## Accessibility and fallback

With reduced motion there is no beam or lag: all panes are evenly lit and readable from the start. Each pane is a focusable region, so keyboard focus lights it fully and Enter fixes the light. Screen readers get all six inscriptions as headed sections regardless of light. At 390px the stacked panes are full width with 17px text. Without scripts the window is shown lit.

## Not this

Not Lantern House, a walk through dark rooms in sequence with a lamp; this is one flat window seen whole. Not De Stijl Cells, where cells expand and lines slide to rebalance, and not Kaleidoscope, a turning symmetric pattern. It must never show religious scenes, or hide text from those who cannot point.
