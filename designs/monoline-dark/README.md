# Monoline Dark

One table on matte black. Every job, project, skill, course and link is a row on hairline rules, and exactly one row is selected at any time, marked by a lime bar two pixels wide. It is driven with the arrow keys, though a mouse or a thumb does as well. Full brief: [059-monoline-dark](../../briefs/059-monoline-dark.md).

## What a visitor does

| Key | What happens |
| :--- | :--- |
| <kbd>↑</kbd> <kbd>↓</kbd> | The bar moves a row. A one-line summary fades in at the row's far end, so holding the key reads the whole career |
| <kbd>Enter</kbd> or <kbd>→</kbd> | Opens the row beneath itself. <kbd>Enter</kbd> also closes it, and on a contact row it follows the link |
| <kbd>←</kbd> or <kbd>Esc</kbd> | Closes the row. On a row that is already closed, closes every other one |
| <kbd>1</kbd> to <kbd>6</kbd> | Jumps to a group |
| <kbd>Home</kbd> <kbd>End</kbd> | First and last row |

With a mouse, the row under the pointer is the selected one and a click opens it. On a small screen, tap a row, or use the bar at the bottom: its arrows repeat while they are held.

The footer shows the position ("07 of 19") and lights the key just pressed. When an open row is taller than the window, the arrows read through it before they leave it.

Lime means two things only: you are here, or still going.

## What it shows

| Group | Comes from | Not shown when |
| :--- | :--- | :--- |
| The heading | `basics.name`; the first sentence of `basics.summary`, or `basics.label` | the sentence: both are empty |
| `profile` | About (`label`, `location`, `summary`, `extras.why`), How I work (`extras.how`), Outside work (`extras.outside`, `interests`), What comes next (`extras.next`) | each row on its own |
| `experience` | `work` | there are no jobs |
| `projects` | `projects`, then `extras.sideProject`. The kind is the first keyword, the place is the site of the link | there are none |
| `skills` | `skills`. Opens to each skill and where it was used | there are none |
| `education` | `education` | there is none |
| `contact` | `basics.email`, `basics.url`, `basics.profiles` | there are none |

- **Marks.** A lime dot is current, a ring is finished, a half dot is the side project, a square is study (lime if it is still going). A job with no end date is current. If no job has dates, only the first is. A project is current when it has a start and no end; one without any dates gets a ring.
- **Used in** is made only from words in the résumé: a job or project counts when its own text names the skill, or when one of its keywords is part of the skill's name. Each is a link to that row.
- **Many rows.** A group of more than ten keeps its eight newest and folds the rest under "show 7 earlier", which is a row like any other. The side project stays out of the fold.
- **Long titles** are cut in the row and given whole in the detail. A row with nothing more to say does not open.
- Columns are as wide as this résumé needs, and a column nobody fills (years, place) is left out.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `accent` | a hex colour, `#rgb` or `#rrggbb` | The selection bar and the current marks. One too dark to read on black is ignored. |
| `fold` | a whole number from 3 | The most rows a group shows before its older ones fold. |
| `sections` | any of `profile`, `experience`, `projects`, `skills`, `education`, `contact` | Which groups there are, and their order. The number keys follow it. |

## Widths

- **Desktop (1280px):** a row is one line, 34px high, in a table of 980px at most: mark, years, title, place, kind and the summary.
- **Tablet (820px):** rows have two lines, with the place under the title, which leaves the summary its own two lines at the far end. The bottom bar holds the position, the groups and the up, down and open buttons.
- **Phone (390px):** mark, title and years, with the place underneath. The summary moves into the bottom bar, above three 48px buttons.

For right-to-left scripts the columns reverse, the bar moves to the right and the left and right arrows swap. Where the résumé is mostly in a script the monospace does not have, the sans takes its place.

## Without motion, or without scripts

Things only fade; nothing slides. With reduced motion every change is instant. Without scripts it is a static table with every row and every fold open. If the scripts never arrive, the rows and folds open by themselves after four seconds. Printed, it is black on white with everything open.

## Fonts

Inter Tight and Martian Mono, both under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The page's own words (group names, kinds, "used in", the key hints) are in English whatever the résumé's language.
- On tablet and phone a row has two lines, where the brief's rows are one; the brief asks for this on phone only.
- Arabic, Hebrew, Chinese, Japanese, Korean and other scripts missing from the two typefaces use the sans on the visitor's device.
- A contact row has no detail, so a very long link is cut in its row and not shown whole anywhere on the page.
