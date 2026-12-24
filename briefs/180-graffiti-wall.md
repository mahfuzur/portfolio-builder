---
id: 180
slug: graffiti-wall
name: Graffiti Wall
family: craft
origin: new
layout: canvas
navigation: draw
motion: particle
storytelling: pieces
complexity: 3
compute: medium
---

# Graffiti Wall

## Direction

The page is a concrete wall far longer and taller than the screen, stained by rain and marked with board lines from the day it was poured. The visitor arrives in front of the biggest piece on it: the person's name in fat outlined letters with a hard drop shadow, and next to it a pasted paper poster with one sentence about who they are. Further along, each section has a painted title piece of its own, surrounded by marker tags, peeling stickers and paste-ups. The details are not painted yet. They wait as card stencils taped to the concrete, and the visitor is holding a spray can. Drag across a stencil and paint mists through the cut letters; the card drops away and the words stay on the wall.

## Visual identity

- **Palette:** concrete `#b9b6ae`, damp concrete `#8d8a83`, outline black `#16161a`, hot pink `#ff3d81`, teal `#19c2b5`, yellow `#ffd23f`.
- **Typefaces:** Bungee Shade for the big pieces, Stardos Stencil for sprayed text, Permanent Marker for tags and notes.
- **Texture and imagery:** concrete is layered noise with drip stains, seams and tie holes. Pieces are thick-stroked letter shapes with flat fills, a highlight line and a shadow. Stickers have curled corners. All canvas and SVG.

## Layout and navigation

The wall is a pannable plane about five screens wide, with pieces in order from the name at the left end to the contact stickers at the far end. The visitor's main act is drawing: a one-finger or mouse drag sprays in the current colour, with three cap colours in a crate at the corner. The trackpad, arrow keys or a two-finger drag move along the wall, and a thin map of the whole wall along the bottom jumps to any piece. On a 390px phone a can and hand toggle chooses between spraying and moving, and the pieces stack into a wall two screens wide.

## Signature interaction

Spraying a stencil. Stencilled words land in outline black whatever cap is on, and only through the cut shapes, so a quick pass leaves faint letters and a slow one leaves them solid with runs. When about two thirds are covered the tape gives and the stencil falls. The visitor uncovers each job or project by their own hand, and their own marks stay up for the visit.

## Motion

Paint is particles: a cone of fine droplets with a soft edge, denser near the centre, that builds up where the can lingers and sends a drip down after a second. The single authored moment comes on load, when a white highlight is sprayed along the name in one pass.

## Storytelling

Title pieces are painted already; their contents are sprayed by the visitor.

| Resume part | Appears as |
| :--- | :--- |
| About | The name piece and its poster, with a second poster of a longer paragraph |
| Experience | A teal piece followed by a row of stencils, one per job, oldest furthest left |
| Projects | A pink piece with square stencils, each revealing a project and its outcome |
| Skills | Marker tags written around a yellow piece, grouped by colour |
| Education | A small stencilled plaque low on the wall, like a builder's date mark |
| Contact | A sticker cluster by the corner, each sticker a link, never hidden by a stencil |

## Any person's content

The wall is as long as the content needs. Each stretch holds eight stencils; many jobs simply extend that stretch to the right, and beyond sixteen the earliest share one wide stencil. No projects means that stretch is never built, and an empty or missing section leaves no title piece. Nobody's photo is pasted up. A long name tightens its letter spacing, then breaks into two rows of letters. Long paragraphs go on paste-up posters, which grow taller. Outline, fill and shadow are effects and not part of the font, so non-Latin names get the same treatment in a heavy system face, and for right-to-left scripts the wall starts at its right end and runs left.

## Accessibility and fallback

Each stencil is a button: focus it from the keyboard and press Enter, and it sprays itself and falls. A "paint everything" control does the same for the whole wall. The words behind stencils are ordinary text that screen readers reach in order without spraying anything. With reduced motion paint appears as flat fills with no droplets or drips. At 390px the toggle and caps are 48px. Without canvas the sections show as posters on a grey page.

## Not this

Not Wet Canvas, where pigment is brushed on a fine-art canvas and the story hangs as a mural. Not Blackboard, whose chalk lessons are written and wiped by scrolling. It must never use real crew names, slogans or tags, and never turn into a clean page with a spray-paint font on top.
