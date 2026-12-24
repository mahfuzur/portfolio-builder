---
id: 071
slug: spreadsheet
name: Spreadsheet
family: screen
origin: new
layout: sheet
navigation: filter
motion: still
storytelling: cells
complexity: 2
compute: light
---

# Spreadsheet

## Direction

A workbook open on screen: a grid of pale lines, lettered columns across the top, numbered rows down the side and a row of sheet tabs along the bottom edge. The first tab is called Read Me. On it a merged block of cells holds the person's name in large type, and two rows below one cell holds a sentence about them, the way a careful colleague labels a file before sharing it. The other tabs are Experience, Projects, Skills and Education, each a tidy table whose bold header row stays frozen on a tinted band. Click any cell and the bar above the grid shows its whole contents, however long. Column headers carry small filter arrows. There is no animation; the sheet just recalculates. It suits people whose work already lives in rows.

## Visual identity

- **Palette:** sheet white `#ffffff`, gridline `#d9dde3`, header band `#eef2f7`, ink `#1f2328`, selection blue `#1a5fd0` for the active cell and tab, chrome grey `#f3f4f6` for the row and column headings.
- **Typefaces:** Carlito for everything in cells. Inconsolata for the contents bar and cell references.
- **Texture and imagery:** none beyond one-pixel gridlines. The active cell has a 2px blue outline with a small square at its corner. The Experience sheet draws a thin bar inside each row's duration cell, its length the years in that job.

## Layout and navigation

From the top: a cell reference box and contents bar, the column letters, the grid, the sheet tabs, and a status line that reports how many rows are showing. Filtering is the navigation. Each header's arrow opens a small menu to sort the column either way or tick which values to keep, and tabs switch sheets. Arrow keys move the active cell. On a 390px phone the grid scrolls sideways inside its own frame with the first column frozen, and the contents bar becomes a bottom sheet showing the selected row as labels and values.

## Signature interaction

Cells cut long text to one line; the contents bar never does. Select a Summary cell and the bar opens to the full paragraph. A few cells on Read Me are live formulas that count rows on the other sheets, and selecting one shows the formula itself. The visitor learns that the resume is data they can sort, filter and check.

## Motion

None. The active cell moves in one step, filters apply within a frame, and a tab swaps the whole grid at once. The authored moment is the first filter: rows disappear together, the surviving row numbers turn blue and skip, and the status line changes from "12 rows" to "4 of 12", exactly as a real sheet reports hidden rows.

## Storytelling

A sheet per part, a row per item, a fact per cell.

| Resume part | Appears as |
| :--- | :--- |
| About | The Read Me sheet: name block, the sentence, and label and value cells for plain facts |
| Experience | A sheet with columns for start, end, duration bar, role, organisation and summary |
| Projects | A sheet of name, year, role, result and link, sortable by any column |
| Skills | A sheet of area, skill, first used, last used and where, filterable by area |
| Education | A short sheet of qualification, institution and year |
| Contact | A block of label and value cells at the foot of Read Me, with links in blue |

## Any person's content

Rows scale to any number, and many rows are what a sheet is for: fifteen jobs or forty skills keep their header frozen and their filters useful. An empty section has no tab, and a missing value is simply a blank cell. No photo has a place here. A long name widens its merged block across more columns and wraps to two lines. Long text shows as one cut line in its cell, and the contents bar grows to six lines before scrolling. In right-to-left scripts the whole sheet flips so the first column is on the right; cells accept any script through font fallback.

## Accessibility and fallback

The grid has proper row and column headers, so screen readers announce a cell as "Role, row 5, ward nurse". The contents bar and the row count are live regions. Filter menus open and close from the keyboard. Reduced motion needs no changes because nothing moves. At 390px the frozen column keeps each row identifiable. A link downloads the workbook as plain comma-separated files. Without scripts every sheet prints as an ordinary table in order.

## Not this

Not Account Book, a cloth-bound paper ledger with rolling figures. Not Dense Spec Sheet, a printed data sheet with a sidebar of filters and no cells to select. Not Control Panel, which turns the same facts into charts. It copies no product's toolbar, ribbon or colours, and has no joke formula errors.
