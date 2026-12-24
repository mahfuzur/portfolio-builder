---
id: 030
slug: sticky-wall
name: Sticky Wall
family: paper
origin: new
layout: canvas
navigation: arrange
motion: bounce
storytelling: notes
complexity: 2
compute: medium
---

# Sticky Wall

## Direction

Picture the wall of a meeting room an hour after a workshop has ended. It is covered in square paper notes, yellow, pink, blue and green, each with a few words in marker, grouped under strips of masking tape that name the groups. In the middle is one larger cream note with the person's name and a single human sentence. The wall is wider and taller than the screen, so the visitor drags it around to see more. Then they start moving things. A note peels up from its top edge, follows the pointer and sticks wherever it is dropped with a small bounce. The wall is one arrangement among many, and the visitor is allowed to disagree with it.

## Visual identity

- **Palette:** wall `#eef0ec`, yellow note `#ffe066`, pink note `#ff9ebb`, blue note `#8ecdf0`, green note `#b5e48c`, marker ink `#1f2430`.
- **Typefaces:** Permanent Marker for the tape headings; Gochi Hand for the writing on notes; Karla for the few controls.
- **Texture and imagery:** notes are flat colour with a darker band along the top where the glue is and a curled lower corner drawn with a gradient. Tape is translucent beige with torn ends. Small marker doodles (an arrow, a star, an underline) are SVG strokes.

## Layout and navigation

The wall is a plane about three screens wide and two high. Drag empty wall to pan. Groups sit in loose blocks around the cream note, Experience in rows by year. Drag any note to move it. Three words on a tape strip at the top, "by time", "by kind" and "by skill", re-sort the whole wall; "by skill" gathers every job and project around the skill it used. On a 390px phone the wall is two notes wide and pans mostly up and down; a long press lifts a note, and the three sorts sit in a bar at the bottom.

## Signature interaction

Building a Keep row. Drop a note on a group and its neighbours shuffle sideways to make room. Drag a note to the blank tape strip marked "Keep" and it joins a short row the visitor is assembling: their own summary of the person, in their own order. The row survives a reload and prints as one sheet.

## Motion

A lifted note tilts 4 degrees and its shadow widens. Released, it drops, overshoots by a few pixels and settles in about 300ms. When the wall re-sorts, notes leave in a staggered wave and each lands with the same small bounce. The authored moment is on load: the cream note is pressed on last and the notes around it shiver.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The large cream note at the centre, with three yellow notes around it: why, how I work, away from work |
| Experience | Pink notes, one per job, with role, place and years; a second note tucked behind holds the story |
| Projects | Blue notes, each with a name and a one-line result, placed beside the job they came from |
| Skills | Small green notes of one or two words each, clustered under tape strips by kind |
| Education | Yellow notes with the year written in the corner and the qualification underlined |
| Contact | A sheet with a fringe of tear-off tabs at the bottom right, each tab one link |

## Any person's content

A note holds about 80 characters in three type sizes; anything longer goes on a second note stuck behind the first, which peels forward when tapped. Long names shrink through those sizes on the cream note and then wrap. With many jobs, rows hold four notes, and after twelve the oldest are stacked as a pad labelled "earlier" that fans out when opened. A missing section has no tape strip, and no gap is left for it. No photo is needed: the cream note carries words only. Right-to-left scripts mirror the wall so Experience runs to the left, and non-Latin text is set in Noto Sans at a heavier weight.

## Accessibility and fallback

In the page source the wall is a set of headed lists, so screen readers and script-free browsers get every note in a sensible order. A keyboard user tabs to a note, presses Space to lift it, moves it with arrows and drops it with Space; the three sorts are buttons. Moves are announced, for example "moved to Keep, position 2". Reduced motion removes tilt, bounce and the wave. On a 390px phone notes are 150px squares with 16px writing.

## Not this

Not Kanban Board, whose columns carry fixed meaning and whose cards have labels and status; these groups are loose and any note can go anywhere. Not Infinite Canvas, which is explored by zooming and is not rearranged. It must never become a project-management tool.
