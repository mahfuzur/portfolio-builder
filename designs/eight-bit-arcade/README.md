# Eight-Bit Arcade

The page is the screen of a coin-op cabinet. Left alone it plays attract mode: the name drops in row by row, then a table of achievements, then a look into each level. Press start, and a small lamp walks through single-screen rooms collecting tokens. Every token prints one line about the person; a full set makes that part's story. There is nothing to dodge, no clock and no way to lose. Full brief: [088-eight-bit-arcade](../../briefs/088-eight-bit-arcade.md).

## What it shows

| Screen | Comes from | Left out when |
| :--- | :--- | :--- |
| Title | `basics.name`, `label`, and the first sentence of `summary` (or `extras.why`, or the newest job) | never |
| Home | `basics.summary` in three tokens; `label` and place fill up a short one | all are empty |
| School | `education`, oldest first | there is none |
| One level a job | `work`, oldest first: `summary` and `highlights`. Up to eight levels; with more jobs the oldest share **Early years**, a token each. | there are no jobs |
| Rooftop | `extras.why`, `how`, `outside` (or `interests`), `next`, `sideProject` | all are empty |
| Bonus levels | `projects`, one each. A building goes up a few courses with every token. It is drawn from the project's name, so each has its own. | there are no projects |
| Inventory | `skills` by area. All can be read from the start; each level cleared lights more of them. | there are none |
| Achievements | `highlights` of jobs and projects, under the years the résumé gives | there are none |
| Continue? | `basics.email`, `url`, `profiles`, after the last level or from the menu | there are none; the game then ends on "All clear" |

A room holds five tokens (Early years eight). Lines beyond that join the story on the "Level clear" and pause screens. A line too long for the text bar is dealt out in pages.

## What a visitor does

| | Keyboard | Gamepad | Touch or mouse |
| :--- | :--- | :--- | :--- |
| Walk, or move the cursor | Arrow keys | Directional pad or left stick | The drawn pad; or tap a token or a spot on the floor |
| Confirm; in a room, walk to the nearest token and read on | Enter or Space | South button | The round button |
| Pause, or go back | Escape | Start; east button goes back | Pause |

So the whole game can be read by pressing Enter. **Levels** lists every screen by name for going straight to one, and **Read** shows everything as plain text at 18px.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"attract"`, `"levels"` or `"read"` | The screen the page opens on. |
| `attract` | `true` or `false` | `false` leaves the title standing instead of cycling to the table and the levels. |
| `sections` | any of `about`, `education`, `experience`, `extras`, `projects`, `skills`, `achievements`, `contact` | Which parts there are. The order of the levels is fixed: it is a life in order. |
| `colors` | hex colours for `black`, `white`, `red`, `cyan`, `yellow`, `green` | The six colours everything is drawn in. |

Values that are not valid are ignored.

Fonts, both under the SIL Open Font License and served from your own site: Press Start 2P for titles and the table, Pixelify Sans for the text bar.

## Widths

One game pixel is always a whole number of the screen's own pixels, so nothing is ever blurred.

- **Desktop (1280px):** marquee above, screen in the middle, a card of keys on the left and a menu on the right. A tall window also shows the deck, whose stick and button follow the visitor's.
- **Tablet (820px):** the screen fills the width at three to one, with a large pad and button below.
- **Phone (390px):** the same, with a deeper text bar for thumb-sized reading, a pad with 56px arms and a 56px button. On its side, the pad and the button stand left and right of the screen.

With reduced motion nothing blinks, cycles or drops, and screens cut instead of wiping. Without scripts or canvas, the plain text is the page. Screen readers get that text, and each line as it is collected.

## How it is built

`levels.js` turns the résumé into levels. `art.js` holds every sprite and tile as arrays of letters, `rooms.js` lays them out, finds places for the tokens and the way to them. `engine.js` runs the game at twelve frames a second, `name.js` builds the block letters, `cabinet.js` measures and draws the cabinet. `Game.jsx` keeps track of screens and input, `Screens.jsx` and `TextBar.jsx` hold the words, `Article.jsx` is the plain text.

Every figure, room and tile was drawn for this design.

## Not done yet

- The rooftop level is not in the brief. It was added so that `extras` has a place in the game.
- The résumé does not say which skill belongs to which job, so skills light up in order as levels are cleared, not each with a level of its own.
- The rooms are general ones (an office, a corridor, a workshop and so on), dealt out in order. They do not follow what a job is.
- Rooms, menus and hints are in English, whatever language the résumé is in, and do not mirror for right-to-left scripts; the résumé's own text does read from the right.
- The gamepad was tried with a simulated pad in Chrome, not a real one.
- Looked at only in Chrome.
