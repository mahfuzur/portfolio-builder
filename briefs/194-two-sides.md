---
id: 194
slug: two-sides
name: Two Sides
family: spatial
origin: new
layout: split
navigation: layers
motion: morph
storytelling: sides
complexity: 2
compute: light
---

# Two Sides

## Direction

The screen is cut down the middle. On the left, on dark slate, is working life; on the right, on warm paper, is the rest of it. The person's name is set across the divide so that half its letters are light on dark and half dark on light, and one sentence about them sits just under it on the paper side. Rows run across both halves, one per period, so a job on the left faces what was going on outside work during those years on the right: a move, a course, a child, a garden, a choir. A switch at the top decides which half leads and takes most of the width, and small layer toggles turn kinds of item on and off. Neither side is the footnote.

## Visual identity

- **Palette:** slate `#18222d`, text on slate `#eaf0f4`, paper `#f4e9d8`, text on paper `#2a211a`, work accent `#5fb3c9`, life accent `#d9603b`.
- **Typefaces:** Archivo for everything on the work side, Fraunces for everything on the life side. The name uses Fraunces on both.
- **Texture and imagery:** none beyond the two grounds and a hairline at the divide. Paper carries a light grain; slate is flat. Years are small numerals sitting on the divide itself.

## Layout and navigation

Two panes share the screen evenly, or 70 to 30 when one leads; the following pane shows titles only. Navigation is by layers. A three-way switch sets Work leads, Even or Life leads. Under it, toggles show or hide Jobs, Projects and Skills on one side and Learning, Interests and Places on the other, and rows close up when a layer is off. Turning off a whole side gives the other the full width. On a 390px phone only the leading side is shown, with the other as a 56px strip at the edge, and a two-way switch swaps them.

## Signature interaction

Rows that face each other. Pointing at an item draws a line across the divide to its partner and lights both, so a visitor can see what life looked like during a given job. An item with no partner faces a dotted blank, which is also information.

## Motion

When the lead changes, the divide slides and items change form: a full entry narrows into a one-line chip as its side becomes the follower, and a chip opens out into an entry, the text reflowing all the way with no fade. The name's two colours re-split as the divide moves. The authored moment is the first load, when the paper half opens from the centre line.

## Storytelling

Each resume part belongs to a side and a layer.

| Resume part | Appears as |
| :--- | :--- |
| About | Life side, top row: a paragraph in the person's voice, facing their current role |
| Experience | Work side: one row per job with role, place and years |
| Projects | A work-side layer: entries tucked under the job they belong to |
| Skills | A work-side layer: grouped words in the margin beside the rows that used them |
| Education | The Learning layer on the life side, facing the jobs of the same years |
| Contact | A band at the foot that spans both halves, with the links |

## Any person's content

Rows pair by overlapping dates. Twelve are shown; with many periods the earliest gather into one "earlier" row that opens. If the person gives nothing for life beyond About and Education, that side holds only those and the other rows face dotted blanks. If the life side is empty altogether, the switch is removed and the paper half narrows to a margin for the name. The following pane cuts a long title at 24 characters. A long name wraps to two lines, each split at the divide. Neither side asks for a photo. Readers of right-to-left scripts find work on the right. The split name is two clipped copies, so it works in non-Latin scripts.

## Accessibility and fallback

The switch is a radio group and the toggles are checkboxes, all reachable by keyboard with visible focus. For screen readers the order is row by row, each item labelled with its side. With reduced motion the lead changes in one cut. At 390px the edge strip and switch are 48px targets. Both grounds keep text above 7 to 1. Without scripts both sides stack, work first.

## Not this

Not Diff View, a before and after of one piece of work compared by dragging a divider. Not Seam Studio, where a dragged seam turns blueprint into colour. Not Glass Gradient, whose layers are sheets at different depths. It must never rank the halves, and never fill the life side with invented hobbies.
