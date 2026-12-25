# Vending Machine

Late at night, one machine in a dark corridor. Its lit header is the person's name, and behind the glass every job, project, skill group and course is a pack in a wire spiral. Key in a code, B then 2, and the spiral turns, the pack goes over the edge, falls and lands in the tray. Push the flap and it opens into its story. Full brief: [162-vending-machine](../../briefs/162-vending-machine.md).

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Header | `basics.name`, `label`, `location` | the label and place may be empty; the name takes the whole header |
| Sticker on the glass | the first sentence of `basics.summary`, or of `extras.why`; with neither and no job title, the newest job | all are empty |
| About, one box | `basics.summary`, `label`, `location`, `extras` (`outside` falls back to `interests`) | there is no summary and no `extras` |
| Jobs, cans | `work` | there are none |
| Projects, boxes | `projects` | there are none |
| Skills, packets | `skills`, a packet for each group with its keywords as ingredients | there are none |
| Study, cartons | `education` | there is none |
| Coin return | `basics.email`, `url`, `profiles`, one token each | there are none |

Rows are lettered from A in this order, and a missing part has no row. A row holds up to six slots, four on a phone, and there are eight rows at most. When a part has more items than room, its last slot is a multipack that opens as a list of the rest. A machine with few rows keeps bare shelves under them.

## What a visitor does

- **Types a code** on a real keyboard or on the drawn pad, then Enter. The display repeats every key; a code that is not there gets "Try again" and the codes that are.
- **Or picks a slot** by click, tap, or Tab and Enter. No code is needed.
- **Waits for the thud and pushes the flap.** Enter does it too. Several items can lie in the tray; they knock into each other, and the flap opens the last one to land.
- **Presses the coin return** (or `0`), and tokens drop into the cup: the ways to get in touch.
- **Opens the packing list**, which has everything as plain text, row by row.

Boxes topple end over end, cans tip on to their side and roll along the shelf edge before they go, packets slip. The first drop of a visit is a little slower and rocks on the edge first. All of it is worked out by a small rigid-body engine in `engine.js`, which runs only while something moves.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which parts are in the machine, and the order of the rows. |
| `flap` | `"push"` or `"auto"` | `push`: a landed item waits until the flap is pushed. `auto`: it opens by itself. |
| `sound` | `true` or `false` | Whether there is a Sound button. Sound is always off until the visitor turns it on. |
| `colors` | hex colours for `corridor`, `body`, `interior`, `light`, `display`, `accent` | The dark around the machine, its paint, the space behind the glass, the tube and header, the display's letters, and the yellow of the sticker, Enter key and header. |

The colours of the packs are fixed, so that their lettering always stands out.

Fonts, all under the SIL Open Font License: Anton, VT323 and Lexend as the brief asks, Gochi Hand for the sticker, and Noto Sans for other scripts.

## Widths

- **Desktop (1280px):** the whole machine on one screen. An opened item stands beside it, and the machine moves over to make room, so the next code can be keyed in while reading.
- **Tablet (820px):** a taller machine with bigger packs and keys. An opened item covers its lower half.
- **Phone (390px):** glass, tray, then display and keys under the thumb. The packs carry only their initial, and the name is on the shelf edge, where it can be read. With many rows the page follows a falling item down to the tray.

A right-to-left résumé puts the door with the keys on the left. With reduced motion nothing falls: the pack fades out of its slot and its card opens. Without scripts, on paper, or if the scripts never arrive, the page is the packing list.

## Not done yet

- The brief can be read as moving the keys to the left for every script that is not Latin. That is done only for scripts read from the right; the others change typeface.
- A tin on the shelf shows its role only when it is tall enough, about 130px. The opened item always has it.
- Chinese, Japanese and Korean use a Noto face if the visitor's device has one, and the device's own face if not, because those fonts are very large.
- The words on the machine and the small headings are in English for every résumé.
- When four large items are dropped quickly, one can now and then stay lying on top of the others and look out over the tray.
