# Living-Room Console

A television console's home screen for one person, made to be read from a sofa three metres away. A profile card, a row of large tiles, and a line that says which button does what. Full brief: [079-living-room-console](../../briefs/079-living-room-console.md).

Each tile holds one large line drawing, and together they furnish a living room: an armchair, a longcase clock, pictures on the wall, a chest of drawers, books under a lamp. One floor line runs through them all.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Profile card | `basics.name`, `label`, `location`, the first sentence of `summary` (or of `extras.why`), and `image` or the person's initials | never |
| About (armchair) | `summary`, `extras.why`, `how`, `outside`, `next`; `interests` when there is no `outside` | all are empty |
| Experience (clock) | `work`, one sub-tile per job | there are no jobs |
| Projects (pictures) | `projects`, then `extras.sideProject` marked "On the side". Each has a framed pattern made from its own words. | both are empty |
| Skills (drawers) | `skills`, grouped, in two columns | there are none |
| Education (books) | `education`, one sub-tile per course | there is none |
| Quick menu | `basics.email`, `url`, `profiles`, and the theme and motion settings | the links are left out when there are none |

The row closes up and stays centred when a tile is missing. Sub-tiles come six to a page, with a page marker. A sub-tile with nothing more to tell than it already shows does not open, and the hint line says so by fading "Open".

## What a visitor does

| | Keyboard | Gamepad |
| :--- | :--- | :--- |
| Move, or scroll a story | Arrow keys | Left stick or directional pad; the right stick also scrolls |
| Next or previous story | Left and right | Left and right |
| Open, or visit the link of an open story | Enter | South button |
| Back | Escape | East button |
| Jump between card, tiles and hint line | Tab | Shoulder buttons |
| Quick menu | M | Either centre button |

Plug in a gamepad and press something: the hint line changes from keys to buttons, and the pad gives a short rumble where the browser allows it. That first press does nothing else. A mouse or a finger works too. The address names what is open (`#projects-2`), so it can be shared.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `theme` | `"night"` or `"day"` | The theme the page opens in. The visitor can switch it in the quick menu. |
| `motion` | `true` or `false` | `false` opens the page still. The visitor can switch it in the quick menu. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which tiles there are, and their order. Without `contact` the quick menu has settings only. |
| `colors.night`, `colors.day` | hex colours for `ground`, `tile`, `text`, `sweep`, `accent`, `quiet` | The palette of each theme. The drifting bands are mixed from `ground`, `accent` and `quiet`. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: Lexend, Sometype Mono for the hint line, and Noto Sans (with its Arabic and Hebrew cuts) for other scripts. Chinese, Japanese and Korean use a face from the visitor's own device.

## Widths

- **Desktop (from 1000px):** the row of five, with a line under it naming what is inside the tile in focus. Everything grows with the screen, so a 1920px television shows the same picture, larger.
- **Tablet (820px):** tiles in two columns, the first across both when their number is odd, each with its line of contents inside. The bar at the bottom holds Back and Contact for a thumb.
- **Phone (390px):** full-width bands with the drawing at the end, no hint line, and an opened tile fills the screen.

On touch screens there is no focus ring; a tap opens. Right-to-left résumés mirror the row, the menu's side and the arrows. With reduced motion there is no sweep and the bands stand still. Without scripts the page is a list of all sections in full.

## How it is built

`model.js` turns the résumé into tiles. `index.jsx` holds the home screen, the quick menu and the hint line; `Panel.jsx` holds what a tile opens into. `move.js` finds the next control by looking at where things stand on the screen. `pad.js` reads the gamepad, `backdrop.js` draws the bands on a small canvas, and `glyphs.jsx` has the drawings.

## Not done yet

- On phones text goes down to 20px. The brief's floor of 24px is for a screen across the room, and it holds on tablet and desktop.
- On wide, low screens a page of five or six jobs shows title, employer and dates; the story is one press away.
- The gamepad was tried with a simulated pad in Chrome, not with a real one, so the rumble has not been felt.
- Tile names, headings and hints are in English, whatever language the résumé is in.
- Looked at only in Chrome.
