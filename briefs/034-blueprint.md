---
id: 034
slug: blueprint
name: Blueprint
family: paper
origin: draft
layout: canvas
navigation: zoom
motion: inkdraw
storytelling: drawings
complexity: 3
compute: medium
---

# Blueprint

## Direction

White line on deep blue, the colour of a sun-printed engineering copy. One large drawing sheet fills the screen, with a ruled border and a title block in the lower right corner. Across the top, in stencil capitals large enough to read with the whole sheet in view, is the person's name, and under it one human sentence lettered by hand. The rest of the sheet draws a working life as if it were a building. A plan shows each job as a room, sized by how long it lasted, with dimension lines carrying the years. A section cuts through the same building to show what it stands on. Circled markers point to enlarged details elsewhere on the sheet. From far away it is a diagram; closer in, the notes become readable.

## Visual identity

- **Palette:** sheet blue `#1f4e8c`, deeper border blue `#163a69`, line white `#eaf2fb`, faint grid `#4f79b0`, fold-line blue `#6f93c4`, highlight yellow `#f2d35e`.
- **Typefaces:** Stardos Stencil for the sheet title and title block; Architects Daughter for hand-lettered notes; Azeret Mono for dimensions and reference numbers.
- **Texture and imagery:** everything is line: walls as double strokes, hatching at 45 degrees, dashed hidden lines, ticks for arrowheads. Two paler creases cross the sheet where it was folded, and the blue is slightly mottled.

## Layout and navigation

The sheet is one plane, roughly 4000 by 2800 units. The scroll wheel, a pinch or the plus and minus keys zoom toward the pointer; dragging pans. Detail is tied to zoom in three levels: at full sheet only titles and outlines are drawn; at the middle level room names, dimensions and detail markers appear; close in, the paragraphs of notes can be read. On a 390px phone the sheet opens fitted to the width with the title and plan in view, a double tap steps in one level, and a Sheets button lists the drawings.

## Signature interaction

Following a detail marker. On the plan, a circle split by a line holds a detail number above and a zone reference below. Click it and the view pulls back, crosses the sheet and closes in on that detail: a project drawn large, with leader lines to notes on what was made and what came of it. The visitor reads the sheet the way a builder does.

## Motion

The first time a drawing is seen at a readable zoom, its lines draw themselves in drafting order: centre lines, walls, dimensions, then lettering, about 1.2 seconds in all. The authored moment is on load, when the border is ruled in one stroke and the plan's outer wall follows in a single continuous line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | General Notes: a numbered column of short notes in hand lettering beside the plan |
| Experience | The plan: one room per job, area by duration, years on the dimension lines |
| Projects | Numbered details, enlarged at a bigger scale, each reached from a circled marker in its room |
| Skills | A schedule, the ruled table drawings use for doors and finishes, listing skills against rooms |
| Education | The section drawing: foundations below the ground line, each footing labelled with a qualification |
| Contact | The title block: drawn by, date, sheet number, and a "queries to" row whose entries are links |

## Any person's content

The plan grows along a corridor, one room per job. A job under a year is drawn as an alcove; many jobs, up to twenty, make a long wing, and anything older is merged into a hatched block marked "existing". If there are no projects the details row is not drawn and the sheet is cut shorter. Long names are condensed to 70% width, then set on two lines. No photo is used. Notes hold 80 words each. For right-to-left scripts the title block moves to the lower left and the plan reads from the right; non-Latin lettering uses Noto Sans.

## Accessibility and fallback

The same content exists in the page as a headed outline of notes, rooms, details and schedule, which is what screen readers read and what appears if scripts or graphics fail. Keyboard: Tab moves through rooms and markers in order and the view follows. Reduced motion: lines are already drawn, and jumps between drawings cut instead of travelling. On a 390px phone notes are 16px at the closest level and controls are 44px.

## Not this

Not Infinite Canvas, a white board of loose clusters with one long zoom; this is a single ruled sheet of scaled drawings that refer to each other. Not Museum Floorplan, where a plan is a menu of rooms chosen by number. It must never be a blue background with ordinary web sections on it.
