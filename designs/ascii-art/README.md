# ASCII Art

A night landscape made of typed characters, pale on deep blue: hills of slashes, a lake of tildes, a house with smoke, one tree, a tower on the far hill, a road with numbered posts. The name stands across the sky in block letters. Point at a part of the picture and it retypes itself, outward from the pointer, into a window of readable text; move away and the scenery types itself back. Full brief: [197-ascii-art](../../briefs/197-ascii-art.md).

## What it shows

| In the picture | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Block letters in the sky | `basics.name` | never |
| The plain line below | `basics.name`, `label` (up to 48 letters), the first sentence of `summary` (or of `extras.why`). With neither label nor sentence, the newest job | only the name is left when all are empty |
| House | `basics.label`, `location`, `summary`, `extras.why`, `how`, `outside` (or `interests`) and `next` | there is no place and none of these texts |
| Road, a numbered post for each job, the newest nearest | `work`. Eight posts; a signpost at the end lists the rest | there are no jobs |
| Boats | `projects`, then `extras.sideProject`, which is a rowing boat. Six at most; with more than six, five boats and a buoy that lists the rest | there are neither. The lake goes too, and a hill takes its place |
| Tree, with a fruit for each skill, up to fourteen | `skills`; its window sets them out as branches | there are none |
| Tower | `education` | there is none |
| Letterbox | `basics.email`, `url`, `profiles`, `location` | there is no email, website or profile |

`basics.image` is not used. The stars, hills, leaves and grass are worked out from the name, so each person has their own and it never changes.

## What a visitor does

| | Mouse | Keyboard | Touch |
| :--- | :--- | :--- | :--- |
| Open a window | Rest on a feature. It stays while the pointer is on the feature or in the window | Tab to a feature and press Enter, or press its letter: `H` house, `R` road, `B` boats, `T` tree, `W` tower, `L` letterbox | Tap the feature, or its button below the picture |
| Keep it open | Click | It stays | It stays |
| Next post or boat | Slide along the road; `[<]` `[>]` | `←` `→`, or the letter again | `[<]` `[>]`, or the button again |
| Close | Move away, or click elsewhere | `Escape` | `[x]`, or tap elsewhere |
| Hold the picture still | `\|\|` in the key line | Tab to it | `\|\|` |

Posts that have been read turn yellow. Screen readers are told too.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which features stand in the landscape. Their places are fixed. |
| `idle` | `true` or `false` | Whether the lake, the smoke and one star move while nothing is open. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the scene when the résumé is mostly in a right-to-left script. |
| `colors.ground`, `text`, `dim`, `soft`, `highlight`, `accent`, `window` | hex colours, `#rgb` or `#rrggbb` | Background; characters; distant characters; small print; yellow; coral; the ground of a window. |

Font: Cousine (Apache License 2.0), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** 120 by 40 cells. The lake lies left, the road climbs away to the right. The bottom row is the key line. Very broad screens get more columns.
- **Tablet (820px):** 76 by 62 cells. House, tree and tower stand above, the road crosses the middle and the lake fills the foreground. The key line is a row of buttons.
- **Phone (390px):** 44 by 56 cells. A smaller house and tree, a road that doubles back, the lake below it, and two rows of buttons. Text is 16px whatever the size of a cell, and windows take the full width.

## How it is made

- `scene.js` types the picture. Hills, road, shore and leaves are formulas that choose a key for each cell; buildings and boats are typed by hand. Only plain ASCII. No image is converted.
- `banner.js` holds the two alphabets, five rows and three rows high, with accents. A long name goes from five rows to three, then to two or more lines. A name in another script is drawn once in a system font and typed from how much ink falls in each cell.
- `layout.js` decides how many cells there are, `engine.js` types them, twelve ticks a second, and touches only the rows that changed.
- A window is ordinary text under a heading, laid out by the browser. The engine asks where each letter fell and types that letter into the cell above it; when the last cell is done the real text shows. On desktop and tablet the letters stand exactly on the cells.
- The grid is hidden from screen readers.
- With reduced motion the picture is still and a window opens at once. Without scripts the picture and the name stand at the top, the key line is a row of links, and every text follows below.

## Different from the brief

- On tablets and phones a name takes two lines of five-row letters before it drops to three rows, because one line rarely fits.
- The sentence in the sky stops after 110 letters, between words. The house has all of it.
- On a tablet a window may grow to 32 rows before it scrolls, not 24.
- Small print is `#93a3b8`. The brief's dim `#56657a` is too faint for words and is kept for the picture.
- Cousine's web files have no box-drawing letters. The frame's are real characters whose strokes the stylesheet draws, so they join on every computer.
- The `||` button is an addition, for anyone who finds the moving lake distracting.

## Not done yet

- A name with a word too long for a phone even in the three-row letters, or one that has little room above a long sentence, is typed there in spaced capitals.
- The plain name is always there, but without scripts a name in a script the two alphabets lack has no block letters.
- Scripts Cousine does not have, such as Arabic or Chinese, use a font of the visitor's own computer.
- The page's own words, such as Experience or "At home", are in English only.
- On a phone held sideways, and on phones less than about 650px high, the page scrolls a little.
