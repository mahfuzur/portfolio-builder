# Spreadsheet

A workbook open on screen: lettered columns, numbered rows, a bar above the grid that shows the whole contents of the active cell, and a row of sheet tabs along the bottom edge. The first sheet, Read Me, introduces the person; the others are tables the visitor can sort, filter and check. Full brief: [071-spreadsheet](../../briefs/071-spreadsheet.md).

## What it shows

| Sheet | Columns or blocks | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| Read Me | Name, title, the sentence | `basics.name`, `basics.label` (or the newest post), `basics.summary` | the name is always there |
| | Notes | `basics.location`, `extras.why`, `extras.how`, `extras.outside`, `interests`, `extras.next`, `extras.sideProject` | all are empty |
| | Sheet, Rows, Showing | live formulas over the other sheets | there are no other sheets |
| | Contact | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Experience | Start, End, Years, Role, Organisation, Summary, Highlights | `work` | there are no jobs |
| Projects | Name, Year, Summary, Result, Tags, Link | `projects` | there are no projects |
| Skills | Area, Skill, First used, Last used, Where | `skills`, one row for each keyword | there are no skills |
| Education | Qualification, Institution, Year | `education` | it is empty |

A column with nothing in it is left out, and a missing value is a blank cell. `basics.image` is not used.

## Working the sheet

- Click a cell and the bar shows all of it, up to six lines before it scrolls. Links show their full address there.
- The arrow in a column heading opens a menu to sort the column either way or tick the values to keep. The rows that stay keep their numbers, which turn blue and skip, and the status line changes from "12 rows" to "4 of 12".
- Rows and Showing on Read Me are formulas (`COUNTA`, `SUBTOTAL`, `MIN`, `MAX`). Selecting one shows the formula, and its reference is a button that goes to the range. They are worked out from the same rows the sheets show, so filtering Projects changes its Showing cell.
- Type a reference such as `D4` or `Skills!B3` into the box at the top left and press Enter to go there.
- Keyboard: arrow keys, Home, End, Page Up and Page Down move the active cell; Enter follows a link, opens a sheet, or opens a heading's menu; Escape closes the menu. Tab leaves the grid.
- "Download as CSV" saves one zip file holding a comma-separated file for each sheet, with every row and the full text.
- Nothing moves, so reduced motion changes nothing. With scripts off, and in print, every sheet is laid out in order as an ordinary table with nothing cut.

## How the figures are worked out

- **Years** counts months, first and last included, when both dates have a month, and whole years otherwise. A job with no end date runs to the current month. The bar is drawn against the longest job on the sheet.
- **First used, Last used and Where**: a résumé does not say when a skill was used. These are filled in only when the words of a job or project name the skill, in full or as one side of an "and" ("Grading and drainage" is found by "drainage"). Otherwise the cells stay blank. Use the `used` setting to give them yourself.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sheets` | any of `experience`, `projects`, `skills`, `education` | Which sheets there are after Read Me, and their order. |
| `opens` | `readme` or the name of a sheet | The sheet the workbook opens on. |
| `used` | `{ "CAD": { "first": "2014", "last": "2021-06", "where": "Some Studio" } }` | What to write for a skill in First used, Last used and Where, in place of what was found. |
| `colors.sheet`, `colors.gridline`, `colors.band`, `colors.ink`, `colors.accent`, `colors.chrome` | a hex colour, `#rgb` or `#rrggbb` | Cells, lines, header band, text, the blue of selection and links, and the grey of the headings and foot. White text sits on `accent`, so keep it dark. |

## Widths

- **Desktop (1280px):** on Read Me the notes and the list of sheets stand side by side. A wider window adds blank columns.
- **Tablet (820px):** every column still fits without scrolling. Rows are 44px high and a whole column heading opens its menu.
- **Phone (390px):** the bar becomes a sheet at the bottom that lists the selected row as labels and values, with buttons for the row above and below. The grid scrolls sideways inside its own frame with the first column frozen, and the naming column (role, project, skill) is moved to the front so that it is the frozen one. Read Me stacks its blocks.

When most letters in the name, title and summary are Arabic or Hebrew the whole workbook runs from right to left.

## Fonts

Carlito in the cells and Inconsolata for the bar and references. Both are under the SIL Open Font License, loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Not done yet

- The brief lists a role for each project. The résumé format has no such field, so there is no Role column on Projects.
- The workbook's own words (sheet names, headings, months) are in English whatever the résumé's language.
