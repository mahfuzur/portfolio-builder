---
id: 043
slug: swiss-grid
name: Swiss Grid
family: movement
origin: draft
layout: grid
navigation: scroll
motion: snap
storytelling: numbered
complexity: 1
compute: light
---

# Swiss Grid

## Direction

Twelve columns, one typeface, black on white, and a single red. The design follows the International Typographic Style of the 1950s: a modular grid decides where everything goes, text is set flush left and ragged right, and nothing is decorated. The first screen places the person's name in the largest of three sizes across the first eight columns with one human sentence at text size in the last four columns, aligned to the top of the name. A numbered index of sections runs down the left edge, 01 to 06, and a small red square marks the one in view. Scroll, and each numbered section snaps to the same grid. Order is the whole of the style, and the page can show its working.

## Visual identity

- **Palette:** white `#ffffff`, black `#111111`, signal red `#e2231a`, grey for secondary text `#6f6f6f`, grid-overlay tint `#f1f1ef`.
- **Typefaces:** Inter Tight at 400 and 700, in three sizes only: 15px, 28px and a display size of 96px. No second family; Noto Sans stands in for scripts it lacks.
- **Texture and imagery:** none on the surface. Projects carry abstract figures built from the grid's own modules: circles, quarter arcs and bars in black with one red element, generated from the project's name. Rules are 1px black.

## Layout and navigation

A 12-column grid with 24px gutters, 80px margins and an 8px baseline governs every element. Scrolling moves section to section, with a snap point at each section's top rule. The index on the left is fixed and can be clicked, but scroll is primary. On a 390px phone the grid becomes four columns with 16px margins; the index turns into a single line under the name, years sit above roles, and snapping loosens to proximity so long sections scroll freely.

## Signature interaction

Showing the grid. Hold G, or switch on the small control labelled Grid, and the columns, row modules and baselines appear over the page in pale red. Every edge of every block of text sits on a line. Resize the window with the grid on and the columns recount, twelve to eight to four, while the blocks step to their new places. The visitor is shown the rule the page obeys and can check it.

## Motion

Nothing fades or slides smoothly. When a section arrives its blocks jump into position in two hard steps of one module each, 60ms apart, and stop. The authored moment is the load: the grid shows for 400ms, the name locks in column by column, and the grid is removed.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | 01: three short paragraphs in columns five to ten, the first line of each in bold |
| Experience | 02: rows with years in columns one and two, role and employer in three to seven, account in eight to twelve |
| Projects | 03: modules four columns wide, numbered 03.1 onward, each with a generated figure and a caption |
| Skills | 04: four columns of lower-case lists under bold group names, aligned on the baseline |
| Education | 05: the same row structure as Experience, so the two read as one continuous table |
| Contact | 06: one link per line in the 28px size, black, turning red on hover or focus |

## Any person's content

Rows repeat for each job, so one job and many jobs, fifteen or more, use the same structure and differ only in length. Projects show nine modules, three rows of three; further projects continue as plain rows. An empty section is removed and the others are renumbered so the sequence has no gap. The name never scales fluidly: it steps from 96px to 64px to 44px and breaks at word boundaries, flush left. Long paragraphs keep a measure of 60 characters. No photo is used. Right-to-left scripts mirror the grid, with text flush right and the index on the right; non-Latin scripts use Noto Sans at matched weights.

## Accessibility and fallback

The page is plain semantic HTML in reading order, with numbered headings and a navigation list, and it works fully with scripts off; only the grid overlay and the stepped arrival are lost. Keyboard focus is a 2px red outline. Screen readers ignore the overlay and the generated figures, which are marked decorative. Reduced motion: blocks are in place on arrival and snapping is disabled. At 390px text is 16px, and red is never the only signal.

## Not this

Not Block Daily, which shares a snapping grid but fills it with colour blocks and changes by tabs; this has one colour and moves by scroll. Not Raw Brutalist, which refuses design: here every measure is chosen. It must never add a second typeface, a second accent or centred text.
