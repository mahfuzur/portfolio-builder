# Isometric Apartment

A one-room flat with two walls cut away, standing on a pale table like an architect's model. Each piece of furniture holds one part of the résumé. Pick it and it hops, and a card opens beside it. Full brief: [151-isometric-apartment](../../briefs/151-isometric-apartment.md).

## What a visitor does

- Picks furniture, or the label pinned to it, to open its card. Picking the bare floor, the cross or Escape closes it.
- Takes a project off the bookshelf, by pressing the thing on the shelf or its name on the card. It jumps forward, turns once, and its story opens beside it. "Put it back" returns it with a wobble; "Take the next one" swaps it.
- Presses one notebook, jar or frame to go straight to that job, skill group or degree. While a long card is scrolled, the notebook, jar or frame being read moves out a little.
- Drags the table to turn the room up to twenty degrees. It springs back.
- Presses the plant, the coat or the coffee table, which hop and open nothing.

By keyboard, Tab goes through the labels in reading order, Enter opens a card, the card's own text and links come next, and Escape closes it and returns to the label.

## What it shows

| Furniture | Section | Comes from | Things on it |
| :--- | :--- | :--- | :--- |
| Armchair | About | `basics.label`, `location`, `summary`, `extras.why`, `how`, `outside` (or `interests`), `next`, `sideProject` | |
| Desk | Experience | `work` | a notebook for each of the newest eight jobs; older ones are in the drawer |
| Bookshelf | Projects | `projects` | one thing each, twelve to a bookcase, two bookcases at most; any after that are in a lidded box on the floor |
| Kitchen counter | Skills | `skills` | a jar for each group, up to twelve |
| Wall frames | Education | `education` | a framed certificate each, up to ten |
| Hall table | Contact | `email`, `url`, `profiles` | letters and a telephone |

- A square beside a job, project or skill group on a card has the colour of its thing in the room.
- Furniture for an empty section is not built and the room is made smaller. Without degrees there is a window over the desk; without skills the kitchen wall goes.
- Above the room are the name and the first sentence of the summary, or the label when there is no summary. The plate by the door has the name, or initials when the name is longer than 18 characters.
- Plain cream and grey books only fill the shelves. They stand for nothing.
- For right-to-left scripts the room is its own mirror image and cards prefer the other side.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which furniture is in the room. The order does not change. |
| `arrival` | `true` or `false` | Whether the furniture drops in when the page opens. |
| `colors.table`, `wall`, `floor`, `armchair`, `accent` | a six-digit hex colour | The table, plaster, floorboards, the armchair and what matches it, and the coral of the door, cushion and telephone. |

A value that is not valid is ignored.

## Widths

- **Desktop (1280px):** the name stands in the empty corner above the left-hand wall. The room is as large as it can be without touching it.
- **Tablet (820px):** larger lettering above, the room across the whole width, and lower cards that can open under their furniture.
- **Phone (390px):** the room keeps one angle in the top half, with a button for each piece of furniture under it. The card is a sheet over the lower half.

A window lower than 480px (a phone on its side) scrolls a little.

## Without 3D

The page is sent as a flat drawing of the same room above its cards, and stays that way without scripts or WebGL 2. "Read it as a plain page" shows it at any time. With reduced motion nothing drops, hops or turns: the open furniture gets a coral outline and cards appear at once.

The room is drawn only while something in it is moving, and never while the page is hidden.

## Files

`model.js` turns the résumé into sections, `room.js` lists every part of the flat as plain data, `kit.js` shapes the parts, `scene.js` is the light, camera and movement, `fit.js` places the room and the cards in the window, `Live.jsx` is the page with the room, `flat.js` and `Plain.jsx` the page without it, `Cards.jsx` what is written on the cards.

Fonts: Lexend and Figtree, with Noto Sans for Greek and Cyrillic and the Noto faces for Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site.

## Not done yet

- Chinese, Japanese, Korean and other scripts not listed above use the visitor's own system font.
- The design's own words ("Kitchen counter", "Put it back") are English only.
- On a phone the things on the shelves are smaller than 44px. The names on the card do the same job.
