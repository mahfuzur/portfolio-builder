# Cinema Marquee

The front of a small picture house at night. The name burns in bulbs across the canopy, a sentence stands on the letter-board under it, and every job and project has a poster of its own in a lit case. Nothing leads to another page: a poster comes off the wall, the doors open, the ticket window has the links. Full brief: [109-cinema-marquee](../../briefs/109-cinema-marquee.md).

## What a visitor does

- **Watches the power come on.** The canopy is dark, then the bulbs catch in a ragged run from the first letter to the last. Two fail. The board, the cases, the red signs and the doors light up behind them.
- **Presses the letter-board.** The capitals come down and go up one at a time, in reading order, on the end of an usher's pole. There are up to three sentences, and the dots at the side count them. Pressing again during a change goes straight on to the next one.
- **Takes a poster off the wall.** Its case blinks once and stands empty while the poster is out, at full size, with its story on a sheet beside it. The arrows, or the arrow keys, go through all of them.
- **Goes in by the glass doors** for the lobby card, which has everything about the person in full.
- **Reads the brass frame** beside the doors for the skills, and **the ticket window** for the links, one to a ticket.
- **Taps a dead bulb.** It stumbles and catches.

By keyboard, Tab goes through the board, the cases, the doors, the skills frame and the ticket window. Enter opens, Escape closes, and focus goes back to where it was.

## What it shows

| Part of the front | Comes from | Not there when |
| :--- | :--- | :--- |
| Bulb lettering | `basics.name` | always there |
| The wings of the canopy | `basics.label`, `basics.location` | each when it is empty: stripes take its place |
| Letter-board | the first sentence of `basics.summary`, then the first sentences of `extras.why`, `how`, `next` and `outside` that fit | always there: with none of these it gives the label and place, and the newest job; with nothing at all, "Welcome" |
| Posters, "Now showing" | `work`: the position as the title, the employer as the studio line, the years on the brass plate | there are no jobs |
| Posters, "Also showing" | `projects`: the name as the title, the first two keywords above it | there are no projects |
| Credits at the foot of a poster | `skills`, one group to a poster in turn; all of them once it is off the wall. Without skills, the project's own keywords | both are empty |
| Brass frame beside the doors | `skills` | it is empty |
| Lobby card behind the doors | `basics.summary`, `extras.why`, `how`, `outside` (or `interests`), `next`, `sideProject` | all are empty: the doors are then only doors |
| Foundation stone | the first two of `education`; with more, all of them on the lobby card | it is empty |
| Ticket window | `basics.email`, `url`, `profiles` | all are empty |

- **Six posters hang on the front**, three a side. Room left on one side is filled from the other list, one list alone is shared over both sides, and a single poster hangs large beside the doors.
- **Seven to twelve:** a red sign points round the corner to the side passage with the next six. On a phone they hang on the same wall.
- **More than twelve:** the rest are on the full programme, on the lobby card, which lists every one and opens each as a poster.

### How the bulbs are placed

Nothing is prepared by hand. Each letter is drawn large off screen in Poiret One, thinned to its middle line, and that line is followed with a bulb at equal steps and one on every corner and end (`bulbs.js`). Letters the typeface does not have, such as Hebrew or Chinese, are drawn in the visitor's own font and go through the same steps. A long name closes its bulbs up to six pixels, then goes to two rows (up to four on a phone).

### How the posters are drawn

`arts.jsx` has ten pictures in two flat colours and halftone dots, `Poster.jsx` sets the lettering. The title and employer pick the picture, the colours, which way round it is and small differences in it, so the same résumé always hangs the same posters. No picture appears twice on the front. All of it is invented, and none of it imitates a real poster.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which parts of the résumé the front shows. Their order is the building's. |
| `board` | up to three sentences of your own | What the letter-board says, instead of the sentences it finds in the résumé. Three rails of 28 letters. A longer one is cut with three dots. |
| `deadBulbs` | 0 to 6 | How many bulbs fail when the power comes on. |
| `colors.bulb` | a hex colour | The bulbs and the light they throw on the canopy. |
| `colors.neon` | a hex colour | The red tubes and the "showing" signs. |
| `colors.trim` | a hex colour | The canopy, the tiles and the entrance. |

Values that are not valid are ignored. Fonts: Poiret One, Staatliches and Limelight (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the whole front on one screen, with no scrolling. It scales with the window; a taller window gets a taller canopy, more wall and more pavement.
- **Tablet (820px):** the same front as one upright sheet. The newest poster on each side is large with two small ones under it, and the skills frame hangs over the entrance.
- **Phone (390px):** the front is taller than the screen and is scrolled from the canopy to the wet pavement. The name takes two rows or more, the cases hang two by two, 160px wide, and the entrance stands at the foot.

A wide window lower than about 575px scrolls a little instead of shrinking the lettering further.

## Motion

Bulbs vary in brightness by less than ten percent. Those round the board take slow turns to rest, each changing less than once a second. The "showing" signs dip twice every nine seconds. With reduced motion everything is lit at once and stays steady, sentences and posters change without moving, and nothing repeats. Drawing stops while the canopy is out of view.

Without scripts the front is a still, lit drawing with the name in its typeface, and everything the résumé says follows below it as a plain list.

## Not done yet

- Names in scripts whose letters join, such as Arabic or Devanagari, are drawn as a glowing outline of the visitor's own font, not as a true single tube. On the letter-board they change word by word.
- On a phone a name of many long words uses bulbs closer than six pixels, down to about four, because six would leave too few to a letter.
- The words of the building itself ("Now showing", "Tickets", "Come in") are English whatever the language of the résumé.
