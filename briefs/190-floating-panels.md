---
id: 190
slug: floating-panels
name: Floating Panels
family: spatial
origin: draft
layout: depth
navigation: zoom
motion: camera
storytelling: panels
complexity: 2
compute: medium
---

# Floating Panels

## Direction

A dark room with no visible walls, and in it six sheets of smoked glass hanging one behind another, each offset a little sideways and turned a few degrees. From the doorway the visitor sees them all at once, receding. The nearest sheet is sharp and carries the person's name with one sentence under it; those behind show through it, dimmer and smaller, their titles still legible. A hairline of light runs along one edge of each. Move forward and the camera travels into the stack. It passes through the first sheet, which dissolves as it reaches the lens, then swings slightly to meet the next square on. Pull back at any point and the room opens out again with every section in view.

## Visual identity

- **Palette:** room `#0f1114`, glass `#1c2530`, text `#e8edf2`, cool edge light `#7fb7ff`, warm edge light `#ffb38a`, quiet text `#8a94a3`.
- **Typefaces:** Albert Sans for headings and reading text, Martian Mono for dates, counts and the depth rail.
- **Texture and imagery:** panels are flat rectangles at 60 percent opacity with a one-pixel lit edge and a faint reflection on an unseen floor. A few dozen dust motes give the air some scale. No floor grid, no gradients behind the glass, no pictures.

## Layout and navigation

Panels are spaced evenly along the depth axis, roughly 900px apart, with small offsets left, right, up and down. The visitor moves by zooming: the wheel, a pinch or the plus and minus keys carry the camera forward or back along one path, with a soft stop at each panel. Clicking any panel in view flies to it. On a 390px phone panels are upright at 86 percent of the width, a vertical swipe also moves the camera, and a depth rail on the right edge has a tick for each panel.

## Signature interaction

Reading through glass. The next section is always visible behind the current one, blurred by distance, so the visitor can tell how much remains by how deep the room still goes. An overview control pulls the camera back to the doorway, where all six titles can be read together.

## Motion

One camera on a gently curved track. It eases away from a panel, rolls a degree or two as it turns toward the next and steadies in front of it, while distant panels sharpen as they come near. The entrance is the one authored moment: the view begins low at the doorway, lifts, and the first panel's edge lights.

## Storytelling

Each section is one hanging sheet, read in order of depth.

| Resume part | Appears as |
| :--- | :--- |
| About | The nearest panel: name, sentence, and a paragraph below them |
| Experience | A panel of job rows; choosing one slides a thinner sheet forward with its detail |
| Projects | A panel divided into framed panes, one per project, each stepping forward |
| Skills | A tall narrow panel hung to one side, with words in groups |
| Education | A small low panel passed on the way to the back |
| Contact | The last and brightest panel, against the back of the room, with the links |

## Any person's content

Panels never grow tall; the room gets deeper. A panel lists six rows, and with many jobs a second sheet titled "earlier" hangs directly behind the first. A missing section is not hung and the spacing closes up. A long name scales down to the panel's width, then wraps. Long paragraphs raise a panel to four fifths of the view and scroll inside it after that. No panel is reserved for a photo. Right-to-left scripts mirror the sideways offsets, and since panels are ordinary HTML, non-Latin text sets normally.

## Accessibility and fallback

Panels are real elements moved with 3D transforms, so text stays selectable and in document order for screen readers. On a keyboard, Tab steps from panel to panel and the camera follows focus. If reduced motion is requested, the camera cuts with a cross-fade and the motes are removed. At 390px rail ticks are 44px tall. If transforms are unsupported, the panels stack as dark cards down a page.

## Not this

Glass Gradient also hangs translucent sheets, but they drift over soft colour and are switched on and off as layers. Worlds Within is one unbroken zoom into scenes held inside objects. Infinite Canvas keeps everything on one flat board. It must never add a neon floor grid or turn the panels into a carousel.
