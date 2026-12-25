# Swiss Grid

Twelve columns, one typeface, black on white and a single red, in the manner of the International Typographic Style. The name is set large in the first eight columns with one sentence beside it, and the résumé follows in numbered sections that all snap to the same grid. Hold **G**, or switch on **Grid**, and the columns, row modules and baselines appear, so a visitor can check that the page keeps its own rule. Full brief: [043-swiss-grid](../../briefs/043-swiss-grid.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The name, 96, 64 or 44 pixels | `basics.name` | never |
| The sentence beside it | the first sentence of `basics.summary`; without one, `basics.label`, or the newest job | all are empty |
| The facts at the foot of the first screen | `basics.label` and `basics.location`; the newest of `work` | empty, or already used as the sentence |
| About: up to three paragraphs, the first line of each in bold | 1: the rest of `basics.summary`. 2: `extras.why` and `extras.how`. 3: `extras.outside` (or `interests`) and `extras.next` | all are empty |
| Experience: a row for each job | `work` | there are no jobs |
| Projects: nine modules with figures, later ones as rows | `projects`, then `extras.sideProject` as the last | there are none |
| Skills: lower-case lists | `skills` | there are none |
| Education: the same rows as Experience | `education` | there is none |
| Contact: one link per line | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

When a section is left out the others are renumbered. `basics.image` is not used: the design has no photographs.

Each project's figure is drawn from its name (`Figure.jsx`) on four by three of the page's own modules: circles, quarter arcs and bars in black, with one red element. The same name always gives the same figure, and no figure is of the same kind as the two before it.

## The grid

| | Desktop, from 1120px | Tablet, from 720px | Phone |
| :--- | :--- | :--- | :--- |
| Columns | 12 | 8 | 4 |
| Gutter, margin | 24, 80 | 24, 80 | 16, 16 |
| Name | 96 in columns 1 to 8 | 64 in columns 1 to 4 | 44, full width |
| Index | numbers in the left margin | the same, 48px apart | one line under the name, which stays at the top |
| Experience | years 1–2, role 3–7, account 8–12 | years 1–2, the rest from column 3 | years above the role |
| Figures in a row | 3 | 2 | 1 |

The baseline is 8 pixels everywhere and a row module is 72 pixels with 24 between. The visible grid is drawn from the same CSS values the text is placed with. While it is on, a strip at the foot of the window gives the measures at the current width, and they recount when the window is resized.

A name steps down a size when its longest word would not fit its columns.

## Movement

- **Opening:** the grid shows for 400ms, the name locks in column by column, the grid goes.
- **Arrival:** the blocks of a section jump two modules into place, 60ms apart. They are moved, never hidden.
- **Snapping:** on touch screens, the browser's own (mandatory on a tablet, proximity on a phone). With a mouse or trackpad, `snap.js` finishes the move in the direction the visitor was scrolling, in two hard steps, because the browser's version returns a single notch of the wheel to where it began. Long sections scroll freely.
- With reduced motion there is no opening, no arrival and no snapping.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sections are shown, and in what order. Remove one to hide it. |
| `opening` | `true` or `false` | Whether the grid and the name play the opening. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page and the type. |
| `colors.red` | a hex colour | The one signal colour: the square in the index, one element of each figure, hover, focus, and the visible grid. |
| `colors.grey` | a hex colour | Secondary text. |
| `colors.tint` | a hex colour | The margins while the grid is on. |

## Fonts

Inter Tight at 400 and 700, with Noto Sans for scripts it lacks (Arabic, Armenian, Bengali, Devanagari, Ethiopic, Georgian, Gujarati, Gurmukhi, Hebrew, Kannada, Khmer, Malayalam, Sinhala, Tamil, Telugu and Thai). All are under the SIL Open Font License, loaded at build time and served from your own site. A name in a right-to-left script turns the whole grid round.

## Choices worth knowing

- The brief puts the index down the left edge and the years in columns one and two, so the index stands in the margin as numbers. On the first screen, and on hover or focus, it spells out the section names on column one.
- The red square stands at 01 on the first screen, before any section has been reached.
- Skills are printed in lower case, except words with more than one capital, so CAD stays CAD.

## Not done yet

- The brief says that only the visible grid and the arrival are lost with scripts off. Two more things are: snapping, because the window scrolls and a design may not write rules for the whole document, and the mark for the section in view. The page still reads and links in full.
- Chinese, Japanese and Korean use the sans-serif on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The page's own words (section names, "Next", "Side project", "Grid") are in English only.
