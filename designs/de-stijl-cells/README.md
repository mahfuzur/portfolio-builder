# De Stijl Cells

One flat composition that fills the screen and does not scroll: heavy black lines, an off-white field, and a few planes of red, blue and yellow. The widest white cell holds the person's name; every other cell with a label is a part of the résumé. Click a cell and its lines are pushed outward in three hard jumps, the others shrink to slivers, and the text appears once the lines have landed. Full brief: [053-de-stijl-cells](../../briefs/053-de-stijl-cells.md).

## What it shows

| Cell | Comes from | Opened |
| :--- | :--- | :--- |
| White, the widest | `basics.name` and the first sentence of `basics.summary` (or `basics.label`, or the current job) | title, place, the summary in two columns, then `extras` in thin-ruled boxes (`interests` stand in for `extras.outside`) |
| Red | `work` | one ruled row per job: years narrow, role wide |
| Blue | `projects` | smaller rectangles of unequal size, one per project; with more than twelve, the last one is "All work" and lists the rest |
| Yellow | `skills` | words in thin-ruled boxes, by area |
| Grey | `education` | a two-line row per qualification |
| White, lower corner | `basics.email`, `basics.url`, `basics.profiles` | links in capitals |

A part with nothing in it stays as a grey rectangle without a label, so the picture keeps its balance. Two more plain white rectangles belong to every composition. If there is nothing more to say than the name and the sentence, the name's cell does not open.

## How the picture is drawn

`layout.js` weighs each part (number of entries, length of text, years of work) and gives it a share of the field between a twelfth and a third. It then tries several plans of lines on a grid of 12 by 8 (desktop), 8 by 12 (tablet) or 4 by 10 (phone), and keeps the one that comes nearest to those shares, keeps the name widest, avoids the middle and balances the colours. The person's name seeds the search, so the same résumé always gives the same picture and different ones rarely agree. A long name gets one more row.

## Using it

- Click or tap a cell to open it, and again (or press Escape) to close it. Slivers open directly.
- With a mouse, the cell under the pointer pushes its own lines a little.
- Tab follows reading order: About, Experience, Projects, Skills, Education, Contact.
- An open cell is in the address (`#projects`), so it can be linked to.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which cells open. One left out becomes a plain grey rectangle. Without `about` the name stays but does not open. |
| `labels.<section>` | text | The word in the corner of a cell. |
| `colors.field`, `line`, `red`, `blue`, `yellow`, `rest` | a hex colour (`#abc` or `#aabbcc`) | The six colours. Text on each turns black or white, whichever reads better. |

Fonts: Jost for capitals and Public Sans for reading, with Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for scripts they lack (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** lines 10px. An open cell takes about 70 percent; slivers stay around it on all sides, with upright labels where they are narrow.
- **Tablet (820px, upright):** its own plans on a tall grid, lines 8px. Slivers are at least 44px on their short side.
- **Phone (390px):** four columns by ten rows, lines 6px. An open cell takes everything above one 56px strip that holds the other cells.

## Other choices

- A name in a right-to-left script mirrors the whole composition. Set `labels` to have the corner words in the same language.
- With reduced motion the grid changes in one step and the first paint is still.
- Without scripts, the composition is followed by every part as a plain headed block, and the cells link to them.
- On a phone the strip has another order than the resting picture, so only the open cell moves in jumps; the others take their place in the strip at once.

## Not done yet

- Cell sizes come close to the share each part should have, not exact: lines stay on the grid, so two parts that hold about the same can differ in size. On a phone the smallest cell is 3 of 40 squares, a little under a twelfth.
- Chinese, Japanese and Korean names are set in the visitor's own heavy sans-serif instead of Noto Sans, because those font files are very large.
- The headings inside the opened About cell ("Why I do this", "How I work" and so on) and the word "Close" are in English and have no setting.
- The brief says every line runs edge to edge. Here some do and others stop at another line, because cells of free sizes need both.
