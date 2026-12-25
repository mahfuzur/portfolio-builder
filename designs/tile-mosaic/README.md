# Tile Mosaic

A wall of glazed square tiles, all the same: two quarter-circle arcs, both centred on one corner. Turned and glazed differently they make stars, waves, scales, braids, a checker and rings. The name sits in a plain field with a medallion for each section around it. Choosing a medallion turns the whole wall, ring by ring, into that section's pattern. Full brief: [176-tile-mosaic](../../briefs/176-tile-mosaic.md).

## What it shows

| Section | Pattern | Comes from | Hidden when |
| :--- | :--- | :--- | :--- |
| Opening wall | rings and ribbons in thin washes | `basics.name` and one line: the first sentence of `basics.summary`, else `basics.label`, else the latest job | never |
| About | cobalt stars with a pale ring where four meet | `basics.summary`, `basics.label`, `basics.location`, `extras` (`interests` stand in for `extras.outside`) | there is no summary, no `extras` and no `interests` |
| Experience | waves | `work`, six jobs, then an "Earlier" tile | there are no jobs |
| Projects | scales | `projects`, eight plaques, then an "Earlier" tile | there are no projects |
| Skills | a braid | `skills`, one lettered tile for each keyword | there are no skills |
| Education | a checker of stars and rings | `education` | there is none |
| Contact | saffron rings | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

## Using it

- Choose a medallion to open its section. The name tile at the top left, or Escape, goes back.
- Tap a patterned tile to turn it a quarter. It stays that way until the section changes.
- By keyboard, the last stop on the page is the loose tiles: arrow keys choose one, Enter turns it.
- An open section is in the address (`#projects`), so it can be linked to.

## How the wall is drawn

- `patterns.js` holds one small rule per pattern: the turn and the two glazes of the tile at each place.
- `layout.js` counts where everything sits, in whole tiles.
- `wall.js` paints the tiles on canvas in bands of four rows. Only turning tiles are repainted, and bands far from the window are released.
- The text is ordinary HTML over the wall. Before scripts run it is a plain page: the name, then every section under its heading.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sections have a medallion, and their order. |
| `labels.<section>` | text | The caption and heading of a section. |
| `colors.grout`, `plain`, `cobalt`, `turquoise`, `saffron`, `ink` | a hex colour (`#abc` or `#aabbcc`) | The glazes, the grout and the text. Lettering on a coloured tile takes `ink` or `plain`, whichever reads better. |

Fonts: Marcellus for lettering and Figtree for reading (both SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop:** 16 tiles across, or more and smaller ones when the window is too low for twelve rows. Three medallions on each side of the name.
- **Tablet, upright:** 11 tiles across, medallions of three by three in rows above and below the name.
- **Phone:** 6 tiles across, medallions of two by two in two rows of three. An open field takes the full width.

## Not done yet

- Looked at in pictures only, with each section opened by its address. Nobody has yet pressed things in a running browser: a medallion, the "Earlier" tile, another plaque, a loose tile, Escape, and the whole page by keyboard.
- The page without scripts was checked in its HTML (every section's text and headings are there), not by eye. Right-to-left names are handled in the code but were not tried with a résumé.
- A 3 by 3 medallion shows a cut-out of its pattern, so some figures run off its edge.
- The brief asks for each tile to be an SVG square. They are painted on canvas instead, to keep a long wall light on a phone.
- "Back to the wall", "Earlier" and the small headings in About are in English and have no setting.
