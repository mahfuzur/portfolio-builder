---
id: 049
slug: raw-brutalist
name: Raw Brutalist
family: movement
origin: draft
layout: table
navigation: open
motion: still
storytelling: links
complexity: 1
compute: light
---

# Raw Brutalist

## Direction

This page has not been dressed, and it says so. White background, black text in whatever serif the browser falls back to, links in the blue that links have always been and purple once visited. At the top is a first-level heading with the person's name, at the size the browser gives a heading, then a paragraph containing one human sentence, then a horizontal rule. Below the rule is a table with visible borders: number, kind, title, where, when. Every job, project, skill group, qualification and contact route is one row of that table, in one list. Click a row and the detail opens directly beneath it. That is everything. No images, no icons, no fonts to download, no animation. The page states its own size in bytes at the bottom.

## Visual identity

- **Palette:** white `#ffffff`, black `#000000`, link blue `#0000ee`, visited purple `#551a8b`, target-row yellow `#ffff00`, header-cell grey `#c0c0c0`.
- **Typefaces:** none are loaded. Text uses the browser's default serif and dates its default monospace; where a fixed look is wanted, Tinos and Cousine are open faces with the same proportions.
- **Texture and imagery:** none. Borders are 1px solid black, with 2px around the table. Structure is the ornament: the table caption, the column headings, the row numbers and the rule are all shown.

## Layout and navigation

One table, the full width of the window up to 900px, left aligned, never centred. Rows are in a fixed order: about first, then jobs newest first, projects, skills, study, contact. Clicking a row's title opens a detail row beneath it spanning all columns; clicking again closes it. Two links above the table read "open all" and "close all". On a 390px phone the Where column folds into the title cell as a second line, so the table fits without sideways scrolling, and rows are 44px high.

## Signature interaction

Open rows are written into the address. Open rows three and seven and the address ends in a fragment naming them, so the link can be sent to someone who then sees exactly those rows open. "Open all" turns the index into a complete printable resume in one click. Inside a detail, skills appear as bracketed links; following one jumps to the skills row and marks it yellow.

## Motion

There is no movement of any kind: no transitions, no fades, no smooth scrolling, no hover effects beyond the underline the browser already gives. The one authored moment is that change: the open row's left border goes from 1px to 8px of solid black in a single frame, and the detail is simply there.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The sentence under the name, and row 1, kind "about", opening to three plain paragraphs |
| Experience | Rows of kind "job": title is the role, then employer and place, then years in monospace |
| Projects | Rows of kind "project", each detail ending in a blue link with its address printed in full |
| Skills | One row per skill group, opening to a comma-separated list that other rows link to |
| Education | Rows of kind "study" with the course as title and the institution under Where |
| Contact | The last rows, kind "contact", where the title itself is the link and nothing needs opening |

## Any person's content

Because everything is a row, quantity changes nothing but length: one job is one row and many jobs, fifteen or fifty, are that many rows, numbered. Nothing is capped and nothing is cut short; long titles and long names wrap inside their cells, and detail text runs as paragraphs no wider than 70 characters. A kind with no entries is simply absent from the table: no projects, no project rows. No photo is used. Right-to-left scripts need only the document direction set, after which the table mirrors by itself; non-Latin scripts are drawn in the reader's own default fonts.

## Accessibility and fallback

This is the baseline every other design falls back to. The table has a caption and header cells; each title is a button or, with scripts off, a native disclosure element, so it opens without any code running. Keyboard order is document order and focus rings are the browser's own, left alone. Screen readers announce row number, kind and state. Reduced motion needs no special case. At 390px text is the default 16px and nothing overflows.

## Not this

Not Neo-Brutalist, which is loud, coloured, outlined and thrown about; this has no colour to speak of and nothing moves. Not Nineties Homepage, a nostalgic table page with blinking labels and a counter: there is no nostalgia here, only defaults. It must never be given a custom font, a shadow or a transition.
