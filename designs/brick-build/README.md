# Brick Build

A green baseplate on a white table, six plots marked out on it, and a heap of loose studded bricks waiting beside each. The name is already up, printed across the tiles of a low white wall. The rest is for the visitor to build: every brick pressed into place prints its line on the leaflet beside the plate. Full brief: [167-brick-build](../../briefs/167-brick-build.md).

## What a visitor does

- **Chooses a plot**, on the plate or in the leaflet. Its bricks hop, the next one is held out above the heap, and an outline shows where it goes.
- **Presses the brick in**: a tap on it, the button in the leaflet, or a drag to within a stud and a half of its place. It is pulled down, squashes, springs back, and its line is printed at that moment. The last brick makes the whole model jump and land square.
- **Has it built** with "Build it for me", two bricks a second. "Build everything" on the cover puts up all the models at once.
- **Takes a model apart**: its bricks pop off from the top back to the heap.
- **Touches a brick in place** to find its line. The flap of the finished letterbox opens and shuts.
- **Turns the table** a quarter either way, with the two buttons or by dragging the table sideways.

By keyboard the button in the leaflet stays the same one from first brick to last, then leads to the next model, so Enter alone goes through the whole site. "Show the text now" prints a section without building it, and "Read it as a page" gives everything as an ordinary page.

## What it shows

| Model | Comes from | A brick is |
| :--- | :--- | :--- |
| Name wall | `basics.name`, on two rows of tiles when it is long; the first sentence of `basics.summary` is on the leaflet | |
| House | the rest of `summary`, `extras.why`, `extras.how`, `extras.outside` with `interests` | one of these, four at most; with fewer, the house comes in fewer and larger bricks |
| Tower | `work`, oldest at the foot, years on every side | a storey; one job is a hut |
| Bridge | `projects` and `extras.sideProject` | a span with its number; after ten a second deck starts |
| Striped wall | `skills`, a colour band for each group | a keyword, or the group when it has none |
| Arch | `education`, oldest at the foot | a course of both pillars; the newest carries the arch |
| Letterbox | `extras.next`, `basics.email`, `basics.url`, `basics.profiles` | one of these |

- A part that is empty has no plot, no heap and no page, and the numbers close up.
- More than twelve jobs: the oldest share a double-height base marked "earlier". More than six schools do the same. More than twenty spans: the last one lists the rest. With very many skills a brick stands for two or more.
- Without any link there is no letterbox, and `extras.next` moves into the house.
- `basics.image` is not used, and there are no figures in the scene.
- A name in a right-to-left script mirrors the table: the leaflet is on the left and the plots run from the right.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"loose"` or `"built"` | Whether the models wait as heaps or are already standing when the page opens. They can be taken apart either way. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which models there are. Their places on the plate do not change. |
| `colors.red`, `yellow`, `blue` | a six-digit hex colour | The bricks, the buttons and the drawings. Print on a brick turns black or white to suit. |
| `colors.plate`, `colors.table` | a six-digit hex colour | The baseplate and the table. |

A value that is not valid is ignored.

## Widths

- **Desktop:** the table fills the window and the leaflet lies on it at the right.
- **Tablet, held upright:** the plate above, the leaflet below as two open pages, the step on the left and the printed lines on the right.
- **Phone:** the plate in the top half, the leaflet in the bottom half. Bricks are tapped, not dragged, and the button to press stays in view while the lines scroll.

## Without 3D

The page is sent as ordinary sections, each with its step drawings above its list, and stays that way without scripts or WebGL 2. With reduced motion bricks appear in place, and models come apart at once. Nothing is drawn while nothing moves, or while the page is hidden.

## Files

`model.js` turns the résumé into models and lines, `shapes.js` says where every brick is, `mesh.js` shapes them in 3D, `heap.js` piles them up, `scene.js` is the table, camera and hand, `Drawing.jsx` draws the same bricks flat, `Live.jsx` is the leaflet beside the table, `Plain.jsx` the page without it.

Fonts: Fredoka and Atkinson Hyperlegible, with Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for other scripts (all SIL Open Font License). Chinese, Japanese and Korean text uses the fonts of the visitor's device.

The bricks are this design's own: broad, low studs with a dish in the middle, and a course height of 0.8 stud. It is not affiliated with any toy maker.

## Not done yet

- Section names, buttons and the word "earlier" are in English whatever the language of the résumé.
- The step drawings are not mirrored for right-to-left scripts.
