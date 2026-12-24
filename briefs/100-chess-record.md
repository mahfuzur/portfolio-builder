---
id: 100
slug: chess-record
name: Chess Record
family: game
origin: new
layout: split
navigation: open
motion: snap
storytelling: moves
complexity: 2
compute: light
---

# Chess Record

## Direction

Two things lie side by side: a chessboard drawn as a book diagram, and the score sheet of a game in progress. The game is a life. In the sheet's header, where the players are named, White is the person, and the line for the occasion holds one sentence about them. Each move White makes is a decision they took: a course begun, a post accepted, a project launched. Black's replies stand for circumstance and are played without comment. Moves are written in figurine notation, small piece symbols in place of letters, so the record reads the same in any language. Click a move and it opens to a short annotation in the person's words, while the board jumps to that position. The last line of the sheet reads: your move.

## Visual identity

- **Palette:** paper `#f6f1e4`, ink `#1e1e1c`, light squares `#e9dfc6`, dark squares `#a9966a`, oxblood `#8c2f2a` for the selected move and last-move marks, pencil blue `#3f5c8a` for annotations.
- **Typefaces:** Old Standard TT for the sheet's printed headings and move numbers; Spectral for annotations; Noto Sans Symbols 2 for the figurines.
- **Texture and imagery:** the board is a flat diagram with hatched dark squares and pieces drawn as simple SVG figurines. The sheet is ruled in two columns with a faint fold. No clocks, ratings, engine bars or any real match or player.

## Layout and navigation

A split: board on the left at up to 560px square, score sheet on the right. Opening is the control: click a move, or reach it with Tab and press Enter, and its annotation unfolds in place under that row while the board shows the position. Arrow keys step a move at a time. The six piece types in a legend under the board each open a list of one skill area. On a 390px phone the board stays pinned at the top at 358px and the sheet scrolls beneath it.

## Signature interaction

The person's own marks. Beside any move they may put the annotator's signs: an exclamation mark for a decision they are proud of, a question mark for a mistake, both together for a gamble. A visitor scanning the sheet sees at once where the turning points were, including the ones that went badly, and opens those first.

## Motion

Pieces snap. A move lifts its piece and sets it on the new square in a single step; captured pieces vanish to a tray at the board's edge. The authored moment is the set-up on load: pieces snap onto the board rank by rank, then White's first move is played and opens.

## Storytelling

The career is a recorded game, one decision per move.

| Resume part | Appears as |
| :--- | :--- |
| About | The sheet header: White's name, the sentence, and a note in the person's words |
| Experience | White's moves: one per job, annotated with what was decided and why |
| Projects | Moves too, placed by date among the jobs and flagged with a small square in the margin |
| Skills | The piece legend: six piece types stand for up to six skill areas |
| Education | The opening moves, annotated with where the person learned their craft |
| Contact | The final row, "your move", which opens to the links |

## Any person's content

The template ships one composed, legal game of forty moves, written for it and belonging to no real match. Items are assigned to White's moves in date order, so one item gives a one-move record and forty give the full game; with many more, the oldest are grouped several to a move. The game always stops unfinished, marked with an asterisk, so nobody is shown winning or losing. A missing section only shortens the sheet. A score sheet has no photo and neither does this. Long names wrap in the header. Annotations in right-to-left or non-Latin scripts sit under their move in the right direction, and the sheet swaps sides with the board.

## Accessibility and fallback

With reduced motion pieces change square without the lift. Moves are a list of buttons in order, fully usable by keyboard, with the open one marked as expanded. Screen readers hear moves in words, such as "move 7, knight to f3, a gamble", followed by the annotation. At 390px rows are 44px tall. The static page is the sheet with every annotation open.

## Not this

Board Game is a winding track travelled by die with chance cards; nothing here is random and the board is a chessboard. Commit Graph draws history as a branching line of dots. Crossword Page is also a board beside a list, but there the visitor types. No real game or player, no ratings, and no ending in a win or a loss.
