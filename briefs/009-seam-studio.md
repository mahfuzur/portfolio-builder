---
id: 009
slug: seam-studio
name: Seam Studio
family: movement
origin: built
layout: asym
navigation: scrub
motion: morph
storytelling: chapters
complexity: 3
compute: medium
---

# Seam Studio

## Direction

Plenty of white, one grotesque typeface, cobalt blue and butter yellow. A vertical hairline with a round handle runs through the pictures on this page, and that line is the seam. To its left things are finished: solid, coloured, casting a small shadow. To its right the same things are still a blueprint, thin blue outlines with dimension ticks. The opening screen hangs the person's name and a sentence off to the left in large tight type, and gives the right to a toy marble run where balls roll down ramps, through hoops and up a lifting wheel, crossing from drawn to built without noticing. Drag the seam and plan becomes thing. Further down the career is told the same way, as a track laid tile by tile under a rolling marble.

## Visual identity

- **Palette:** white `#ffffff` ground, ink `#14172a` for text, quiet grey `#6c7283` for secondary text, cobalt `#1f3bff` for blueprint lines, the seam and links, butter `#ffc629` for built fills and marbles, hairline `#e3e6ec` for rules.
- **Typefaces:** Host Grotesk alone, at 400 and 600, with the name at display size and tight tracking.
- **Texture and imagery:** none. Flat vector drawing in two states: blueprint is a 1.5px cobalt outline with small crosses at the corners, built is flat fill with one darker side face.

## Layout and navigation

The composition is deliberately off-centre. Type hangs from the left third, pictures push past the right edge, sections alternate their offsets and large areas stay empty. The visitor scrubs: the seam's handle drags left and right, and in the career chapters the scroll position scrubs the marble and the seam along the track. Buttons under the hero move the seam to set positions or pause the marbles. On a 390px phone each picture sits full width above its text, the handle is 44px, and the track zigzags downward.

## Signature interaction

Dragging the seam. Every picture is drawn twice, and the seam decides how much of each version shows: pull it right and outlines fill with colour, pull it left and finished work goes back to being a plan. It shows how this person sees the distance between an idea and a made thing.

## Motion

Shapes change state without changing shape: at the seam a line thickens into a fill and a fill thins to a line. One word of the greeting turns through three verbs, and the cursor is a marble that swells over anything interactive. The authored moment is the seam sliding in from the right on arrival and settling just past centre, building the machine as it goes.

## Storytelling

Chapters run along one track.

| Resume part | Appears as |
| :--- | :--- |
| About | The greeting split around the picture, then a large paragraph that inks in as it is read |
| Experience | One chapter per job on a track of square tiles, the marble rolling on as each is read |
| Projects | Rows with a small half-drawn picture that completes on hover or focus |
| Skills | A compact table in quiet grey beside the projects, grouped by kind |
| Education | The first tile of the track, drawn as blueprint until reached |
| Contact | A full-width sign-off: the name outlined right of the seam and filled left of it, links below |

## Any person's content

The track has a tile per chapter, four to a row on wide screens. Past twelve chapters the oldest fold into one "earlier" tile with a list. Each tile carries one object from a kit of twenty plain forms (house, desk, tower, bridge, tent, ship), set by a tag, by keywords in the job title, or in rotation. Project pictures are generated from the title as a seeded arrangement of three to five primitives (ramp, wheel, hoop, block), so nobody has to supply images. The three verbs default to plan, make, check. With many projects ten rows show and the rest expand. No photo is used. A long name scales to the column and stacks its words. A missing section is left out and the track closes up. Right-to-left scripts mirror the whole page, built side included; non-Latin text falls back to Noto Sans.

## Accessibility and fallback

With reduced motion the marbles stand still and the seam rests at the midpoint, still draggable; the pause button is always present. The seam is a labelled slider that moves in 5 percent steps from the keyboard. Each picture has a text description for screen readers. At 390px nothing overflows sideways, and without scripts every picture is shown built.

## Not this

Not Diff View, which also drags a divider but compares before and after text in red and green. Not Blueprint, a whole drawing sheet in white on blue that you zoom. A before-and-after image slider is the cheap version of this idea.
