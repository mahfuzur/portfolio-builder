---
id: 062
slug: paper-sheets
name: Paper Sheets
family: movement
origin: draft
layout: pile
navigation: open
motion: morph
storytelling: sheets
complexity: 2
compute: light
---

# Paper Sheets

## Direction

Cut paper in confident flat colour, lying in a loose pile on a pale grey table. Every sheet is a plain rectangle whose soft shadow tells how high it sits, with no border, texture or gradient. The top sheet is white and holds the person's name in a rounded geometric sans, a sentence about them, and nothing else. Beneath it, fanned so a strip of each stays visible, lie the others in indigo, teal and amber, each with its section name printed on the exposed strip. One narrow coral tab pokes out from the side of the pile like a bookmark and always means "get in touch". Touching a sheet does not load a new page. The sheet itself rises, grows from the exact spot it was touched and becomes the whole view.

## Visual identity

- **Palette:** table grey `#e9ecee`, white `#ffffff` for the top sheet and opened views, indigo `#3a3f96`, teal `#0e8574`, amber `#f5b21f`, coral `#ff5a4d` for the contact tab only.
- **Typefaces:** Lexend for the name, strip labels and headings. Source Sans 3 for reading text.
- **Texture and imagery:** none on the paper. Height is shown by a two-part shadow at three levels, resting, lifted and open: tight and dark when low, wide and faint when raised.

## Layout and navigation

The pile is centred and 720px wide. Sheets overlap with a 56px strip of each showing and are turned a degree or two so the stack looks hand-laid. Clicking a strip opens that sheet to the full view with a top bar holding its title and a back arrow; the arrow or Escape returns it to its place. Inside an opened sheet, items are smaller pieces of paper that open the same way, one level further and no more. On a 390px phone the sheets run full width without rotation, strips are 64px, and the coral tab becomes a 56px strip along the bottom edge.

## Signature interaction

Growth from the point of touch. The sheet spreads outward from under the finger until its corners reach the corners of the screen, and the strip label slides up to become the heading, all as one object with no cut. A sheet that has been read goes back to the bottom, so unread ones stay on top. The visitor always knows where a view came from.

## Motion

The morph takes 350ms on a decelerating curve, with the shadow widening as the sheet lifts; closing reverses it in 250ms. The authored moment is the deal: sheets land on the table one at a time from the upper right, each shadow tightening as it lands, the white one last.

## Storytelling

In the pile, a coloured sheet stands for each part.

| Resume part | Appears as |
| :--- | :--- |
| About | The white top sheet; opened, a paragraph and three short lines of facts |
| Experience | The indigo sheet; opened, a list of two-line items, each a job that opens further |
| Projects | The teal sheet; opened, a grid of small raised cards, one per project |
| Skills | The amber sheet; opened, rounded chips grouped by area |
| Education | A second white sheet low in the pile with an indigo label strip |
| Contact | The coral tab, which pulls out from the pile's side into a sheet of links |

## Any person's content

There is one sheet per section that has content; an empty section adds none. With many jobs the list inside the indigo sheet scrolls, and past twelve the older ones fold under a dated subheading. Project cards stop at nine with "show all". No photo is required. A long name wraps and the white sheet grows taller. Long strip labels are cut with an ellipsis and shown whole once opened; long paragraphs keep a 66-character measure. Right-to-left scripts mirror the fan and move the tab to the other side; non-Latin text takes a geometric sans that covers it.

## Accessibility and fallback

Strips are buttons, and an opened sheet takes focus, traps it and gives it back on close. Screen readers hear it as a titled view. With reduced motion a sheet cross-fades to full size without travelling. All of it works by keyboard: Tab through strips, Enter to open, Escape to return. Type is white on indigo and teal and dark on amber and coral. Targets are 48px at 390px. If scripts fail, every sheet lies open in order as a coloured section.

## Not this

Glass Gradient also stacks sheets, but translucent ones that float in depth and answer to a layer list. Recipe Cards is a tin of handwritten cards that bounce; Sticky Wall is small notes moved about a wall. The principles are paper, height and meaningful motion, taken without imitating any vendor's component kit.
