---
id: 059
slug: monoline-dark
name: Monoline Dark
family: movement
origin: draft
layout: table
navigation: arrows
motion: fade
storytelling: rows
complexity: 1
compute: light
---

# Monoline Dark

## Direction

Matte black, and on it one table. Hairline rules in dark grey divide rows that each fit on a single line: a small status mark, the years, a title, a place, a kind. Exactly one row is selected at any time, shown by a lime bar two pixels wide at its leading end. Above the table, where a document would carry its title, the person's name is set in a tight sans with one sentence about them, and under that a quiet line names the keys: up, down, enter. The site is driven from the keyboard like a well-made tool, though a mouse or a thumb does just as well. Its pleasure is precision. Columns align, labels are lowercase monospace, and the only colour on screen means "you are here" or "still going".

## Visual identity

- **Palette:** black `#0a0a0a` ground, hairline `#232323`, text `#ededed`, secondary `#8a8a8a` for metadata, selected row `#141414`, lime `#c6f432` for the selection bar and current marks.
- **Typefaces:** Inter Tight for the name, titles and detail text. Martian Mono for years, kinds, key hints and the position counter.
- **Texture and imagery:** none. One-pixel lines and 6px status marks: a filled lime dot for current, a hollow ring for finished, a half dot for side work, a small square for study.

## Layout and navigation

A single table, 980px at most, with columns for mark, years, title, organisation and kind. Section names are rows too, set in the secondary colour. The up and down arrows move the selection, Enter or the right arrow opens a row's detail beneath it, and the left arrow or Escape closes it. Keys 1 to 6 jump to a section. On a 390px phone the columns reduce to mark, title and years with the organisation wrapped underneath, rows respond to taps, and a fixed bottom bar offers 48px up, down and open buttons that mirror the arrow keys.

## Signature interaction

Skimming by arrow key. As the selection lands on a row, a one-line summary fades in at that row's far end before anything is opened, so holding the down arrow reads like running a finger down a ledger. A footer shows the position, such as 07 of 23, and lights the key just pressed. Twenty key presses give the visitor the whole career.

## Motion

Only fades. The lime bar does not slide: it fades off the old row and onto the new one in 90ms. Detail text fades in over 160ms after its space has opened instantly. The one authored moment is the table filling: rows fade in from the top 20ms apart and the lime bar then appears on the first.

## Storytelling

Every resume part is a group of rows in the one table.

| Resume part | Appears as |
| :--- | :--- |
| About | The heading above the table and a first row, "about", that opens to a paragraph |
| Experience | One row per job: lime dot if current, ring if past; opens to what was done |
| Projects | Rows with a kind column; each opens to a summary, a result and a link |
| Skills | One row per area with its skills across the title column; opens to where used |
| Education | Rows marked with the small square; each opens to subject and notes |
| Contact | The last group, one row per link, where Enter follows the link |

## Any person's content

Rows are uniform, so fifteen jobs are simply fifteen rows. A group with many rows, over ten, folds the older ones under a selectable "show earlier" row. An empty group has no heading row. There is no photo. A long title is cut with an ellipsis in its row and shown whole in the detail; a long name wraps above the table. Detail paragraphs wrap at 70 characters. In right-to-left scripts the column order reverses, the lime bar moves to the right and the left and right arrows swap meaning. Non-Latin scripts replace the monospace with the sans.

## Accessibility and fallback

The table is a grid with a roving focus, so screen readers announce group, row position and whether a row is open. The keyboard is the first-class route and the lime bar is paired with a visible outline. With reduced motion every change is instant. Lime appears only on black. At 390px the bottom bar keeps one-handed use possible. Without scripts all details show open in a static table.

## Not this

Dark Premium shares the palette but not the manner: it has large previews, scenes and moving light. Raw Brutalist is also one index, though default-looking, with blue links and no keyboard model. Boot Screen is a firmware menu behind scanlines, and in Console things are typed. No charts, avatars or second accent.
