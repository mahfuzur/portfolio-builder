# Fossil Dig

An excavation square, seen from above and held on one screen. Red and white string divides the sand into lettered cells, and a slate in the corner has the person's name and one sentence on it. Everything else lies under the sand. The visitor's pointer is the brush: each stroke sweeps sand aside until a find is clear enough to get its numbered tag and its entry in the finds register. Full brief: [141-fossil-dig](../../briefs/141-fossil-dig.md).

## What a visitor does

- **Brushes.** Hold and drag, with a mouse, a pen or a finger. A find that is seven tenths clear blows clean, its tag drops beside it, and the register opens at its entry. Moving the brush over the sand without pressing only ruffles it.
- **Follows the spine.** The jobs are one backbone, newest at the head. When a vertebra comes clear, the sand gives way towards the next one, so the line can be followed from cell to cell.
- **Or does not brush at all.** "Site report" shows everything as text and is always in view. "Clear the square" sweeps all of it, and "Bury it again" puts the sand back. Any line of the register offers "Uncover it" for that find alone.

| Keyboard | |
| :--- | :--- |
| Tab to the square, then arrow keys | move between cells |
| Enter or Space | clear the cell. If a find runs on into another cell, the page says which |
| Escape | close the site report |

## What it shows

| Part of the résumé | On the ground | Left out when |
| :--- | :--- | :--- |
| `basics.name`, and the first sentence of `summary` (or `label`) | the slate | only the name is always there |
| `basics.label`, `location`, `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | one small shell lying clean on the surface | the summary, the extras and the interests are all empty |
| `work` | a spine, one vertebra to a job. One job is a single long bone | there are no jobs |
| `projects`, then `extras.sideProject` | shells and leaf prints in turn | there are none |
| `skills` | small shells in one cell, one for each keyword (or for the skill itself when it has none), a kind for each group | there are none |
| `education` | footprints at the oldest edge, one to a qualification | there is none |
| `basics.email`, `url`, `profiles` | the label tied at the edge. Four links fit; with more, "All" opens the list | all are empty |

- **Ribs.** A vertebra has one rib for each of the job's `highlights`, four at most. The size of a bone only follows the room there is.
- **Beside which bone.** A project is laid as near as there is room to the job that names it, or that it names, or else to the job that shares the most months with it. The register says "Goes with find 3" or "Same years as find 3", and claims nothing more.
- **The grid** runs from three by two cells to five by four, by how much there is to bury. A cell with nothing in it has already been dug out.
- **The tray.** The square holds twenty jobs, twenty projects, twenty small shells and twenty footprints. The rest lie ready cleaned in a tray in the margin, and are in the register from the start.
- **The remains are invented shapes.** None is a real species, none has a species name, and no age, depth or size is given. The scale bar has no numbers.
- With a name and nothing else, the square is dug out and there is no register.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"buried"` or `"cleared"` | `"cleared"` opens with everything uncovered and tagged. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are shown. Their order is fixed. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` turns the page round when the name is in a right-to-left script: the register on the left, the cells lettered from the right. |
| `colors` | `sand`, `earth`, `bone`, `string`, `ink`, `slate`: hex colours of 3 or 6 digits | Everything is drawn from these six, the finds included. |

Fonts: Rock Salt for the slate and the tags, Work Sans for the register. Caveat writes a name Rock Salt has no letters for, and Noto Naskh Arabic and Noto Sans Hebrew take over for those scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the square on the left two thirds, the register on the right third: the open entry above, the index of all finds below.
- **Tablet (820px):** the square across the top; under it the index as rows of 44px numbers, with the open entry beside it.
- **Phone (390px):** slate, square and label across the screen, and the register shows one find at a time with previous and next. The small shells are one stop.

Nothing scrolls except a long entry inside the register, and the site report. A window lower than about 560px does scroll.

## How it runs

`model.js` turns the résumé into finds, `layout.js` plans the grid and the spine, `drawings.js` draws the remains, and `ground.js` is the ground. The sand is a sheet of heights over a finished painting; a stroke lowers the heights, and only the patch it touched is lit and painted again. Nothing runs while nothing moves. The same résumé on the same screen always gives the same ground.

With reduced motion there is no dust and the sand simply goes. Without scripts, or without canvas, the site report is the page. It is also what is printed.

## Not done yet

- The first stroke is made by the page, to show what the brush is for. It stops with the find about half clear. The brief does not ask for it.
- On first sight some finds already break the surface a little, so that there is something to aim at.
- The slate lies over the first two cells, which hold nothing. On a phone it lies above the square instead.
- The brief speaks of the label being on the corner peg. Its links need 44px on a touch screen, so it lies in the margin by the corner.
- A small shell's tag is smaller than 44px. The same entries are in the register at full size.
- The page's own words are in English whatever the résumé's language. Scripts outside the fonts above use the visitor's own fonts.
