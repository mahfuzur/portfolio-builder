# Board Game

A printed board game, unfolded on a woven rug. A fat track of coloured squares winds from START in one corner to HOME in another, with the person's name lettered across the middle. The visitor rolls a die, a wooden peg hops along, and every square with a starred border turns up a card. Full brief: [096-board-game](../../briefs/096-board-game.md).

## What a visitor does

- **Rolls the die**, by pressing it or with Space or Enter. It falls from above the window, bounces twice and settles, and the peg hops that many squares.
- **Stops at every star.** A starred square always stops the peg, even in the middle of a roll. The steps left over stay lit on the die, and the next press walks them. No job or project can be jumped.
- **Turns up chance cards** on the question marks. The pack is shuffled, so luck decides which card comes, and "Turn up another" goes through the rest.
- **Fills the tool tray.** Skills are cardboard tokens that drop into their holes at the job squares.
- **Reads any square** by pressing it, or opens "Squares", a list of every card in order.
- **Looks around:** drag, the wheel or the arrow keys move the board, pinching or `+` and `-` change its size, `0` or "Whole board" shows all of it. Escape closes a card.

## What it shows

| On the board | Comes from | Left out when |
| :--- | :--- | :--- |
| The name, the line under it | `basics.name`, `label`, first sentence of `summary` (or of `extras.why`) | the name never; the others when empty |
| START | `summary`, `extras.why`, `extras.how`, `label`, `location` | never; its card always has the name |
| Mustard stars, on the first stretch | `education`, oldest first | there is none |
| Teal stars | `work`, oldest first | there are no jobs |
| Coral stars | `projects`, then `extras.sideProject` | both are empty |
| Tool tray | `skills` | there are none |
| Question marks | the sentences of `extras.outside`, and `interests` | both are empty |
| HOME | `basics.email`, `url`, `profiles`, `extras.next` | never; it is the end of the track |

A project stands after the last job that had begun when the project started. Projects without dates cannot be placed, so they stand after the last job. The résumé does not say which skill belongs to which job, so skills are dealt out evenly in their own order; the cards say only "Tools for the tray". Without jobs they go to the projects, then to the places of study, then to START.

Between stars there are one to three plain squares, more when there is only one star. The board grows with the track. Past forty starred items the oldest share the first starred square.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `work`, `projects`, `skills`, `chance`, `contact` | Which parts are on the board. The order of the track does not change. |
| `unfold` | `true` or `false` | Whether the board unfolds when the page opens. |
| `colors.cream` | a six-digit hex colour | The board. Keep it light. |
| `colors.teal`, `coral`, `mustard` | the same | Jobs, projects and study, and the plain squares. `coral` is also the die and the name. |
| `colors.navy` | the same | Lines, text and the chance squares. Keep it dark. |
| `colors.rug` | the same | The rug. |

## Widths

- **Desktop (1280px):** a wide board with the track round the name. Cards stand on the right, the tray lies open at the lower left.
- **Tablet (820px):** an upright board in five rows. Cards rise as sheets above the die, and the tray is a button.
- **Phone (390px):** a tall, narrow board. The die is a button at bottom centre, with the tray, the list and the whole board as buttons beside it.

The track is laid out afresh for each. For right-to-left scripts it runs from the right corner.

## Without motion or scripts

With reduced motion the board lies open at once, the die shows its number and the peg moves without hopping. Without scripts the squares print as an ordered list under the title. Each roll and landing is spoken to screen readers.

## How it is built

`model.js` turns the résumé into squares. `track.js` winds the line and cuts it up. `Board.jsx` and `art.jsx` print it: a colour plate a little off, a navy line plate on top. `die.js` and `Die.jsx` are the die, `useCamera.js` the view. Everything is SVG and CSS.

Fonts, all under the SIL Open Font License and served from your own site: Fredoka for lettering, Atkinson Hyperlegible for cards, Noto Sans (with its Arabic and Hebrew cuts) for other scripts.

## Not done yet

- The board is not a fixed 2400 by 1600. It is sized to its track, about 1900 by 1210 for the sample and 2530 by 1620 for 26 stars, so the squares keep one size.
- The view opens on the whole board and moves in to the peg at the first roll. The brief centres on the peg from the start, but then the name would not fit the first screen.
- On an even number of rows HOME is in the corner below START, not the opposite one.
- The board lies on a rug, not a table.
- Chinese, Japanese and Korean use the visitor's own system font.
- The game's own words ("Roll", "Tools for the tray", "Home. Come and say hello.") are in English only.
- Looked at only in Chrome.
