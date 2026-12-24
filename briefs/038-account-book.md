---
id: 038
slug: account-book
name: Account Book
family: paper
origin: draft
layout: grid
navigation: open
motion: counter
storytelling: figures
complexity: 2
compute: light
---

# Account Book

## Direction

A ledger lies open at a page ruled in feint blue, with red double rules dividing it into columns. Pasted at the head of the page is a paper label in a clerk's round hand: an account of the person, by name, and below it one human sentence. Under the label the columns begin, each with a printed heading and one large figure in ink: years in work, places worked, things made, skills kept in stock, years of study. The figures are sums, and each is the true total of the entries beneath it. Click a column and it widens across the page to show those entries line by line, while the figure at its head rolls up from nothing as the lines are added.

## Visual identity

- **Palette:** page cream `#f3ecd6`, feint blue `#7fa3c7`, rule red `#c0453d`, ink blue-black `#1d2740`, cloth green `#2e4636`, ochre for the label edge and ribbon `#b88a3a`.
- **Typefaces:** Alegreya with tabular old-style numerals for entries and the large figures; Alegreya SC for column headings; Pinyon Script for the label.
- **Texture and imagery:** the page curves slightly toward the gutter. Ink pools at the ends of strokes, and a few entries carry a neat correction ruled through. The cover shows as a margin of green book cloth.

## Layout and navigation

The page is a grid of five columns: a band of headings and figures above the first three entries of each. Click a heading or its figure and that column opens in place, taking four of the five widths while the others narrow to heading and figure. Inside an open column, each entry line opens again for a paragraph. On a 390px phone the headings form a grid two across; an opened column takes the full width directly below its heading and keeps three fields: date, particulars and amount.

## Signature interaction

The running balance. With a column open, move the pointer or the arrow keys down its entries and the figure at the head rolls to the total as it stood at that line: four years in at the second job, eleven at the fourth. A visitor watches the career accumulate, and sees that the large figure is nothing more than these lines added up.

## Motion

Figures sit on rolling wheels, one per digit; a change rolls each wheel through the numerals between and stops it with a tick. Entry lines are ruled in one after another, 80ms apart, and the figure steps with them. The authored moment is the first column opening by itself on load, counting the years one job at a time.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The pasted label, and a memorandum written across the top of the page in sentences, not figures |
| Experience | The Years column: one line per job, employer and role as particulars, duration as the amount |
| Projects | The Works column: one line per project, with people or months as the amount where known |
| Skills | The Stock column: each skill a line, the years it has been in use entered as its amount |
| Education | "Brought forward" lines at the head of the Years column, and a Study column of its own |
| Contact | The foot of the page: "Remit to", a signature line, and the person's links written out |

## Any person's content

A figure is shown only when it can be computed from at least two dated entries; otherwise the column head carries words ("one post, since 2019") and nothing rolls. A column shows twelve lines, and for a person with many entries, fifteen jobs or thirty skills, a "carried over" line gives the subtotal and continues on a second leaf. If a section is absent its column is not ruled, and the remaining columns share the page. Long particulars wrap with a hanging indent. No photo is used. Right-to-left scripts reverse the column order and put amounts on the left; numerals follow the person's locale.

## Accessibility and fallback

Each column is a table with a caption and a button to open it. The head figure has a text label ("years in work, 14") that screen readers hear once, not on every tick. Keyboard: Tab to a column, Enter to open, arrows through the lines. Reduced motion: figures change without rolling and lines appear together. On a 390px phone figures are 40px and entries 16px. Without scripts all columns are printed open.

## Not this

Not Salmon Financial, a printed market page of listings that is filtered; this is one handwritten page that opens column by column. Not Spreadsheet, which is software with a formula bar. It must never show a figure with no entries behind it, and never put the figures above the person.
