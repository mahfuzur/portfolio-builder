# Hotel Keys

A hotel reception late at night, lit by one desk lamp. Every part of a working life has a room, and every room has a key on the rack behind the counter. Take a key and the view goes along a dim corridor to that room's door. It swings inward, a wedge of lamplight slides over the carpet, and the room can be read. Full brief: [146-hotel-keys](../../briefs/146-hotel-keys.md).

The hotel has no name, and nothing in it is a real place's.

## What a visitor does

- **Takes a key.** A slip in each pigeonhole says what the room holds. Pressing anything on the way skips the walk.
- **Walks on** through the doors to either side, or by the numbered doors under "Upstairs" and "Downstairs" that join a job and its projects.
- **Rings the bell** for a message slip with the ways to reach the person.
- **Opens the register** for the person's own words.
- **Pulls the drawer** under the counter for the oldest keys, when there are more than the rack holds.

Every room has its own address (`#room-102`), and the browser's back button returns to the desk.

| Keyboard | |
| :--- | :--- |
| Tab, or the arrow keys, Home and End on the rack | move over the keys |
| Enter or Space | take the key |
| Escape | back to the desk, with the focus on the same key |

## The numbers

- **101** is the oldest job, and the numbers go up to the current one. That key hangs first, under the lamp.
- **A project repeats the last digits of its job:** 202 and 202a both belong with 102. The `rooms` setting decides first. Otherwise it is the job that names the project or is named by it, or else the job it shares the most months with. The last of these is a guess from the dates, so those rooms are only said to be "from the same years".
- **250 and up** are projects with no such job.
- **001** is where the stay began: education.

The same moon crosses the windows from the first room to the last, and the higher floors see more sky.

## What it shows

| Thing | Comes from | Left out when |
| :--- | :--- | :--- |
| Register on the counter | signature: `basics.name`, with `label` and `location` under it. Remarks: the first sentence of `basics.summary` (or `extras.why`, or `how`) | never. With nothing to remark it is a single sheet that does not open |
| Page of the register | all of `summary`, then `extras.why`, `how`, `outside` (or `interests`) and `next` | all are empty |
| First floor | `work`, a room each | there are no jobs |
| Second floor | `projects`, then `extras.sideProject`, a room each | there are none |
| Luggage room | `skills`: a shelf for each group and a suitcase for each keyword. A group without keywords is one case | there are none |
| Room 001 | `education`, all of it | there is none |
| Bell and message slip | `basics.email`, `url`, `profiles` | there are no addresses |

- The rack takes 24 keys. Past that the oldest go in the drawer, so the fobs never shrink. Undated projects and jobs leave from whichever of the two lists is longer.
- What is left of the last row is a closed board saying what is on each floor. When the rows come out even, it is a strip along the foot of the rack.
- A name goes on a second ruled line before its letters get small. Past 28 characters, or in a script Sacramento does not have, it is set in Lato or the visitor's own font.
- `basics.image` is not used. The signature is the only likeness.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which rooms and things there are. Without `about` the register has the name, label and place only. |
| `rooms` | the name of a project and of the employer it belongs with: `{ "Kiln Yard Pocket Park": "Greyfield & Moss" }` | Chooses the job a project's number repeats. An empty text (`""`) gives it a number from 250 up. An employer who is not in `work` is ignored. |
| `colors.wall`, `wood`, `door` | a dark colour as `#rrggbb` | The night, the furniture, and the doors with the buttons on them. |
| `colors.brass`, `lamp`, `paper` | a light colour as `#rrggbb` | Plates and fobs, the lamplight and the walls of a lit room, the register and slips. |

Values that are not valid are ignored, and so is a colour that would make the words on it hard to read.

Fonts: Marcellus on plates, fobs and signs, Sacramento for the signature, Lato inside the rooms (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** six keys to a row, the bell on the left of the counter, the register in the middle, and the corridor through an arch on the right. A room stands in the middle of the screen in its door frame, with the light spilling out below it.
- **Tablet (820px):** four keys to a row on a taller rack, with the bell beside the register. In a room, the window and the lamp stand above the words.
- **Phone (390px):** three pigeonholes across, 100px each, with the register and the bell as two wide buttons. A room takes the whole screen.

The counter stays at the foot of the screen while a tall rack scrolls behind it. On a window less than 620px high it stops doing that.

For a right-to-left name everything is mirrored: the lamp, the numbering of the rack, the register, and the side the doors are hinged on.

With reduced motion a door is already open and lit when the visitor gets there. Without scripts every room is written out in order under the rack, and each key is a link to its room.

## How it is built

`model.js` turns the résumé into a building. `Lobby.jsx` is the reception, `Trip.jsx` the corridor, door and room, `Texts.jsx` the words of every room, and `art.jsx` the drawings. The styles describe where everything ends up, and the keyframes only say where it came from.

## Not done yet

- The words on the plates, buttons and headings are in English whatever language the résumé is in.
- The brief says "rows of six". That holds from 1000px wide. A tablet has four to a row, so the slips stay readable.
- On a single-sheet register a tall first letter, such as a capital I, just touches the small word "Guest" above it.
