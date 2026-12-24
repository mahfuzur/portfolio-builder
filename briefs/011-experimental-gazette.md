---
id: 011
slug: experimental-gazette
name: Experimental Gazette
family: print
origin: draft
layout: asym
navigation: pan
motion: wipe
storytelling: reports
complexity: 2
compute: light
---

# Experimental Gazette

## Direction

Somebody who stopped believing in columns has laid out an independent paper on one sheet far too large for the screen. A headline climbs the left edge sideways in black condensed capitals three storeys tall. Serif text overlaps a slab of signal orange. A report starts wide, narrows to a thread and finishes in a boxed footnote a long way off. The window opens on the sheet's top corner, where the person's name is set enormous and cropped by the frame, with one plain sentence in a typewriter face tucked beneath and a printed arrow in the margin promising more. Hold and drag to travel. Each report lies under a flat colour slab until it nears the middle of the view, and then the slab wipes off it.

## Visual identity

- **Palette:** sheet `#f4f1ea`, black `#111111`, signal orange `#ff4a1c`, cobalt `#2437d8`, acid yellow `#e6f03a` for highlighter bars, grey `#8b877f` for fine print.
- **Typefaces:** Anton for headlines, Newsreader for report text, Space Mono for labels, panel numbers and fine print.
- **Texture and imagery:** flat print with colour slabs knocked three pixels out of register and overprinted with multiply blending. Thick black rules, registration crosses, printed arrows, and crease lines dividing the sheet into panels as though it had been folded for posting.

## Layout and navigation

The sheet is about three screens wide and two and a half high, with no shared grid: every report has its own width and sits at 0 or 90 degrees. Crease lines mark out panels, and each resume part owns one or more. Movement is panning in both directions, by dragging, by trackpad or by arrow keys, and a locator in the corner shows the whole sheet with a rectangle for the current view. On a 390px phone the sheet is imposed again as a strip two phones wide, panned by touch, and the locator shrinks to a 44px button that opens the overview.

## Signature interaction

Dragging over a place where two reports collide. Whichever is nearer the centre comes forward at full strength while the other drops to a pale tint, so overlapping text is always readable one piece at a time. The overlaps are deliberate: a project is printed across the job it grew out of.

## Motion

A slab slides off its report along the reading axis, downward for sideways headlines and across for level ones, in a third of a second at constant speed. Once uncovered, a report stays uncovered. Panning has a little glide and stops dead at the sheet's edge. The authored moment is the orange slab over the name wiping down on arrival.

## Storytelling

The paper files reports.

| Resume part | Appears as |
| :--- | :--- |
| About | The editorial: the name corner and a statement set wide in large serif |
| Experience | One investigative report per job, with a sideways headline and a boxed "findings" list |
| Projects | Field notes: narrow threads of text that cross a crease and end in a boxed result |
| Skills | A ragged word index printed around the sheet's outer edge |
| Education | A small, dry corrections-and-clarifications box |
| Contact | The imprint panel in the last corner, where a paper prints its address |

## Any person's content

The sheet grows by panels, one for every three reports, up to twelve. With many jobs beyond that, the oldest are set as a "back issues" list in a single panel. Overlap is computed, never random: a project tagged to a job covers 15 percent of that job's width, and an untagged project stands clear. Sideways headlines hold 28 characters a line and then start a second line beside the first. A long name is cropped by the window on purpose but is complete on the sheet and in the locator. Body text keeps a 60-character measure whatever else misbehaves. No photo appears; imagery is slabs, rules and arrows. An empty section gives up its panel and the creases are redrawn. For right-to-left scripts the sheet starts at the opposite top corner and headlines rotate the other way; non-Latin headlines use the heaviest Noto Sans.

## Accessibility and fallback

The document order is linear, and a "Read in order" switch sets everything as one plain column; that column is also what shows without scripts. With reduced motion slabs are absent and panning has no glide. From the keyboard, Tab moves between reports and centres each one. Screen readers get headed articles, and rotated type is real text. At 390px the strip layout applies.

## Not this

Morning Broadsheet keeps to its columns and opens items in place; this paper refuses columns. Constructivist Poster wipes too, but shows one slogan per scroll on a fixed poster, and Infinite Canvas zooms where this only pans. Body text is never rotated, because the sheet must stay legible.
