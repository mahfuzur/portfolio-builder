# Gravity Room

An empty room drawn with four black lines. The name is bolted to the back wall and never moves; everything else has weight. A thick block for every section drops from above and lands in a heap, and whichever block lies on the ledge is printed on the wall above it. Full brief: [196-gravity-room](../../briefs/196-gravity-room.md).

## What a visitor does

- **Picks a block up.** It hangs from wherever it was grabbed, on a short spring. A heavy one trails behind the pointer, a light one keeps up. It is drawn out in front of the heap and is solid again as soon as it is clear, so it can be thrown and knocks the others about.
- **Puts it on the ledge** and reads its text on the wall. The ledge holds one block: a new one pushes the last one off.
- **Clicks or taps a block** instead, and it goes to the ledge by itself. Nothing has to be dragged or thrown.
- **Breaks a cracked block open** with a double-click, a double tap, or "Break it open" on the wall. Its contents burst out and the emptied heading stays behind with a jagged edge. Doing it again puts everything back.
- **Reads a section without opening it.** On the ledge a heading lists what is inside, and each line shows that item's text.
- **"Tidy up"** stacks the blocks by section; the same button then lets them fall again. **"Read as a list"** gives the whole résumé as an ordinary page.

| Key | Does |
| :--- | :--- |
| Tab | Goes through the blocks in section order, and lifts each one to the ledge |
| Enter, Space on a heading | Breaks it open, or puts it back together |
| Enter, Space on another block | Goes to its text on the wall, and from there to its links |
| Escape in the text | Back to the block |

## Weight

A job's block grows with the years spent in it, in size and in mass: ten years is a slab that hardly follows the pointer, three months is a chip. A current job is counted up to the visitor's own date, and a job without dates counts as one year. Projects are equal squares, skills are the lightest.

## What it shows

| Block | Comes from | Inside |
| :--- | :--- | :--- |
| Name and sentence | `basics.name`; the first sentence of `basics.summary`, else `label`, else the newest job | |
| About | `label`, `location`, all of `summary`, `extras.why`, `how`, `outside` with `interests`, `next` | |
| Experience | `work` | a blue slab for each job |
| Projects | `projects`, then `extras.sideProject` | a green square for each |
| Skills | `skills` | a yellow pebble for each keyword, or for the group when it has none |
| Education | `education` | a black tablet for each, with its years when there is room |
| Contact | `basics.email`, `url`, `profiles`; the first of them are always under the floor too | |

- A section with nothing in it has no block. With only a few sections the blocks are larger.
- A section spills twelve blocks at most, fewer in a small room. The rest stay in a crate marked "+3 more", which lists them on the wall.
- When the floor is too full for a section to be opened, the one opened first is put back together.
- A label is set smaller, then cut, when it would be wider than three fifths of the room. The wall always has it in full.
- `basics.image` is not used.

## Nothing gets lost

Blocks do not overlap at rest, so none can lie under another. One that comes to rest on its end is tipped over, and one that lies in front of the wall text is moved. A heap that is wedged too tightly, or cannot be kept below the text, is stacked by itself; that happens when a section with many blocks is opened. Lettering that lands upside down turns round. The links are under the floor, where nothing can fall on them. Nothing is worked out while everything lies still or the page is out of sight.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"drop"` or `"tidy"` | Whether the blocks fall when the page opens or already stand stacked. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which blocks there are, and their order. Without `contact` the links under the floor go too. |
| `colors.wall`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The room, and its lines, type and tablets. An ink that cannot be read on the wall is replaced. |
| `colors.heading`, `job`, `project`, `skill` | a hex colour | The four kinds of block. Lettering turns light or dark to suit. |

Values that are not valid are ignored.

Fonts: Anton and Lexend (SIL Open Font License), loaded at build time and served from your own site. Other scripts use the heaviest face of the visitor's own system.

## Widths

- **Desktop (1280px):** the name on the left, the ledge on the right wall at half height with the text above it, the heap along the whole floor.
- **Tablet (820px, upright):** the name across the full width, the sentence in a narrow column beside the wall text, and a deep floor below.
- **Phone (390px):** the ledge runs from wall to wall in the middle. Text above, heap below, every block at least 48px high.

A window lower than 540px scrolls. A name in a right-to-left script mirrors the room. With reduced motion nothing falls: the blocks stand stacked, go to the ledge at once, and can still be dragged. Without scripts the page is the list.

## Files

`model.js` turns the résumé into blocks, `layout.js` measures the room, the lettering and the tidy stack, `engine.js` is the weight (it knows nothing about the page), `Room.jsx` joins them to the pointer and the keys, `Wall.jsx` prints, `Plain.jsx` is the list.

## Not done yet

- The brief lets the room hold eighty blocks, or forty on a phone. Those are the limits, but the floor is full sooner: with six sections, about twenty-five blocks lie in a 1280px room, and on a phone one section is open at a time.
- On a phone the brief puts the text in the upper two fifths. Name, sentence and text together take the upper half here, so that a paragraph has room, and long texts scroll.
- The brief's "a missing section's heading is never dropped" is read as "it does not fall into the room".
- Rounded pebbles are solid as eight-sided shapes, so a corner can stand a pixel or two off its neighbour.
- Where the floor is narrow, tidy columns are shared by two sections, or laid in courses.
- Buttons, section names and hints are in English whatever the language of the résumé.
- Looked at only in Chrome.
