# Chess Record

A chessboard printed as a book diagram, and beside it the score sheet of a game still being played. White is the person and Black is circumstance. Each of White's moves is a decision they took. Press a move and its annotation unfolds, while the board goes to that position. The last line reads: your move. Full brief: [100-chess-record](../../briefs/100-chess-record.md).

## What it shows

| Résumé part | Appears as | Left out when |
| :--- | :--- | :--- |
| `basics.name`, `basics.label`, `basics.location` | the head of the sheet: White, and the place | only the name is always there |
| first sentence of `basics.summary` | the line "Occasion" | there is no summary |
| the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`) | "Note", which unfolds in the head | all are empty |
| `education`, `work`, `projects` | White's moves, one each, oldest first; a project has a small square in the margin | there are none |
| `extras.sideProject` | the last move | it is empty |
| `skills` | White's pieces, under the board: king, queen, rook, bishop, knight and pawn stand for up to six areas; from the sixth on they share the pawn | there are none |
| `extras.next`, `basics.email`, `basics.url`, `basics.profiles` | behind "Your move" | all are empty; the line stays, and opens nothing |

`basics.image` is not used: a score sheet has no photo.

**Order.** Moves go by first date. A project with only a year comes after a job from that year. An undated entry stays beside its older neighbour in the same list. If a list has no dates at all, studies and jobs go first and projects last.

**The game.** `game.js` holds forty moves composed for this design and checked with a chess rules library: every move is legal, the game belongs to no real match, and it stops unfinished with the sides a pawn apart, under the asterisk that marks a game in progress. One entry plays one move; with more than forty, the oldest share. Black's replies carry no comment.

## Using it

- Press a move, or Tab to it and press Enter. Press it again to fold it.
- Left and Right step through the game from anywhere on the page. Up and Down do the same while a move has the focus. The arrows under the board are for a mouse or a finger.
- Press a piece under the board to see that skill area. The same pieces are ringed on the board.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `marks` | the name of a job, project or school, with `"!"`, `"?"` or `"!?"`, or with `{ "sign": "?", "note": "..." }` | The annotator's signs: `!` for a decision you are proud of, `?` for a mistake, `!?` for a gamble. The note is your own line on why, and opens the annotation. When two entries share a name, add the position or the first year: `"Studio 4, Designer"`, `"Orchard Lane, 2019"`. |
| `black` | a text | The name of the other player. `"Circumstance"` if empty. |
| `sections` | any of `about`, `education`, `work`, `projects`, `skills`, `contact` | Which parts are recorded. |
| `colors.paper`, `ink`, `light`, `dark`, `mark`, `pencil` | a hex colour, `#rgb` or `#rrggbb` | The page, the type and lines, the two squares, the move on the board, the annotations. |

The marks that come with the design belong to the sample résumé. They show nothing for anybody else, so replace them with your own.

## Widths

- **Desktop (1280px):** the board on the left, 560px across, with the pieces under it. Both stay put while the sheet passes on the right.
- **Tablet (820px):** the board and the pieces share a band pinned across the top, and the sheet runs the full width below it.
- **Phone (390px):** the board is pinned at the top, 358px across, and the sheet scrolls under it. The pieces come after the sheet.

## Scripts and fallbacks

With reduced motion the pieces change square without being lifted, and there is no setting up. With scripts off, the page is the sheet with every annotation open and the board in its starting position. If scripts are on but do not arrive, the annotations open by themselves after six seconds. For a résumé in a right-to-left script the board and the sheet change sides, and so do the arrows, on the page and on the keyboard; the notation keeps its own direction.

## Fonts

Old Standard TT (the printed form and the moves), Spectral (titles and annotations), Noto Sans Symbols 2 (the small pieces in the notation), with Noto Serif, Noto Naskh Arabic, Noto Serif Hebrew, Noto Serif Devanagari and Noto Serif Bengali for those scripts. All under the SIL Open Font License, loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Not done yet

- The page's own words ("Score sheet", "A post accepted", "Your move") are in English only.
- A résumé has no field for the annotator's signs, so they are set in `design.json`.
