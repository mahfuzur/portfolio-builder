---
id: 074
slug: diff-view
name: Diff View
family: screen
origin: draft
layout: split
navigation: scrub
motion: wipe
storytelling: changes
complexity: 2
compute: light
---

# Diff View

## Direction

Two versions of the same thing side by side, with a line down the middle that can be dragged. On the left is "before", printed on a faint red tint; on the right is "after", on faint green. The first pair is the simplest. The left pane is an empty page holding only a cursor, and the right has the person's name and one sentence about them, each line marked with a green plus. Every piece of work after that is told the same way, as what it changed: a staff rota that took a day to write by hand, struck out in red, and the same rota built from a template in an hour, added in green. The design argues for a person by showing the difference they made.

## Visual identity

- **Palette:** ground `#fafbfc`, ink `#1f2328`, removed tint `#ffe9e7`, removed mark `#c93c37`, added tint `#e2f6e6`, added mark `#1f8f4a`.
- **Typefaces:** Source Code Pro for the lines in both panes. Libre Franklin for titles, summaries and result notes.
- **Texture and imagery:** none. The divider is a 2px dark rule with a round 40px grip showing two arrowheads. Changed words inside a line get a stronger tint, and runs of unchanged lines fold into a dotted bar that says how many.

## Layout and navigation

Each change is a block: a header with title, year and a count such as "4 removed, 6 added", then a frame split in two, before in the left half and after in the right, rows aligned. Blocks stack down the page, but within a block the divider is the control, with three stops. At the centre both versions show. Dragged to the right edge, only the old state remains, unmarked. Dragged to the left edge, only the new state remains and the freed half shows the result in large type. On a 390px phone one pane shows at a time and the divider wipes between them.

## Signature interaction

Pulling the change across. As the grip moves, the after pane covers the before pane, and at the far end the outcome appears where the old lines were. A visitor who scrubs back and forth watches the same situation with and without this person in it, which is the whole argument of the site.

## Motion

The divider's edge is a hard vertical wipe that follows the hand exactly, with no easing or fade; tints and marks switch on as it passes the centre stop. The authored moment is the first block, which starts on blank "before" and wipes itself to the centre on load, bringing in the name.

## Storytelling

Parts are told as sets of changes, removed lines against added ones.

| Resume part | Appears as |
| :--- | :--- |
| About | The first block: an empty before, and an after of name, sentence and paragraph |
| Experience | One block per job: how things stood on arrival against how they stood on leaving |
| Projects | One block per project: the old way in red, the new way in green, then the result |
| Skills | A block of additions only, one green line per skill, grouped by area |
| Education | A block of green lines, each a qualification with year and school |
| Contact | The last block: "not yet in touch" struck out, the links added beneath |

## Any person's content

The person gives three to six lines for each side of a change. Where no "before" is supplied the left pane stays empty and every line is an addition; a worse past is never invented. Eight blocks show in full. With many more, older ones fold to their header and count. An empty section has no block. No photo is used. A long name wraps over two lines of the first block; long lines wrap within their pane with a hanging indent. Right-to-left scripts swap the panes so before is on the right; scripts without a monospace align by line only.

## Accessibility and fallback

Colour is never the only signal: each line carries a plus or minus and the words "added" or "removed" for screen readers, which receive before and after as two labelled lists. The divider is a slider that the arrow keys move between its three stops from the keyboard. With reduced motion it jumps between stops and nothing wipes on load. At 390px a 44px two-part switch does the same job as the drag. Without scripts both panes stack, before above after.

## Not this

Not Seam Studio, where one seam across a white page turns blueprint drawings into colour: here the things compared are lines of text, block by block. Not Two Sides, which sets work beside life. Not Commit Graph, a history drawn as a line. It is not a page of program code, and it never fakes numbers to flatter an "after".
