# Micro Poster

From across the room it is a poster: a name in heavy condensed capitals, one sentence, and a single large figure in black. Step closer and the black is not ink but type three pixels high, and that type is the whole résumé. A round lens reads it; a click sets the entire sheet at reading size. Nothing on it moves. Full brief: [198-micro-poster](../../briefs/198-micro-poster.md).

## What it shows

| On the sheet | Comes from | Left out when |
| :--- | :--- | :--- |
| The name, and the sentence under it | `basics.name`; the first sentence of `basics.summary`, or `basics.label`, or the newest job | there is none of the three |
| The figure | the first letters of the first and the last name, or one of twelve shapes | never |
| The strip of pale type above the figure | `basics.name`, `basics.label`, `basics.location` | never |
| About | `basics.summary`, `extras.why`, `extras.how` | all are empty |
| Experience | `work`, each job at a red mark with its years in bold | there are no jobs |
| Projects | `projects`, each opening with its name in small capitals | there are no projects |
| Skills | `skills`, words divided by mid dots | there are no skills |
| Education | `education` | there is none |
| Besides | `extras.outside` (or `interests`), `extras.sideProject`, `extras.next` | all are empty |
| Contact, the last lines, and again as links in the bottom margin | `basics.email`, `url`, `profiles` | there are no links |

`basics.image` is not used, and the figure is never a portrait.

## Using it

- **Point** at the figure and the lens shows the words under it. The wheel steps it between 4×, 8× and 16×; so do the three buttons and the `+` and `-` keys. When the sheet is taller than the window the wheel scrolls, and Ctrl with the wheel (or a pinch on a trackpad) steps the lens.
- **Click**, or **tap** on a touch screen, and the whole sheet is set at reading size around that spot, as a page that scrolls. It is ordinary text there: sharp, selectable, with working links. Escape or "Back to the poster" returns.
- **The key** beside the sheet lists the sections and the line each begins on. Pointing at a name moves the lens there, pressing it opens that place.
- **Keyboard:** Tab moves the lens from mark to mark, the arrow keys move it by a few words or lines, Enter opens the sheet there.
- **"Read as a page"** gives the same text at 18px in one column. It is the first thing the keyboard and a screen reader reach, and what shows when scripts are off or fail to arrive.

## How the sheet is filled

The brief asks for one running text. Set in full-width lines it could not be read when enlarged: a line would be two to four screens wide. So the sheet is set in narrow columns, one of which fits a phone at reading size, and **every column holds the whole résumé from top to bottom**. Each part of the résumé is a band across all the columns, so its place on the sheet is the same wherever you point. Side by side, the columns give the statements of a band in a different order, so that neighbours do not repeat each other. One column is the document for screen readers and carries the red marks; the others are marked as decoration.

- **The size of the type** is solved between 2.5 and 4px so that the résumé fills a column once. (The brief allows up to 5px; at 4px the capitals are three pixels high and the edge of the figure is cleaner.) Scripts with dense letters stay at 4px.
- **A long résumé** makes the type smaller first and then the sheet taller. Nothing is cut. On a tall sheet the two initials stand one above the other.
- **A short résumé** leaves lines over. They are shared out, more to the longer parts, and each band tells its own text again until its lines are full; a very short one takes turns with the name. The brief wants repeats in the pale tint only, but then a résumé of one job would have no figure at all. So the repeats fill the figure too, in full ink, and it is always complete. Under the lens and at reading size the first telling is the heavier one: the repeats are lighter in weight in the figure and a shade paler in the ground. They are hidden from screen readers.
- **The figure** is drawn by code and traced into an outline. Two layers of the same live text lie on top of each other, a pale one and a heavy one, and the heavy one shows through the outline. No picture is involved at any size. The weight is a stroke round the letters, so the lines break in the same places in both.
- **At reading size** the lines and the gaps between columns are opened up, and the pale words are set dark enough to read.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `figure` | `"initials"`, `"lighthouse"`, `"bird"`, `"bicycle"`, `"boat"`, `"tree"`, `"kettle"`, `"key"`, `"fish"`, `"house"`, `"lamp"`, `"bell"`, `"leaf"` | The figure. |
| `lens` | `"auto"`, `4`, `8`, `16` | How strong the lens is at first. `auto` picks the step that brings the type nearest to a normal reading size. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `besides`, `contact` | Which parts are on the sheet, and their order. |
| `colors.wall`, `paper`, `ink`, `tint`, `mark`, `lensRim`, `lensPaper` | a hex colour | The wall behind the sheet, the sheet, the figure, the pale type, the red marks, the rim and the paper of the lens. |

Fonts: Big Shoulders and Inter (both SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the sheet at the height of the window, the ways to read on its left, the key in the margin on its right. The lens is 220px across. At reading size the columns run off both edges, like a poster seen from too close.
- **Tablet (820px):** a larger sheet with the key beside it and the buttons in a row below. At reading size, two whole columns.
- **Phone (390px):** the sheet fits the width, the key is a table of contents under it, and the lens, 148px across, only shows the first words. At reading size, one column. Nothing scrolls sideways.

## Not done yet

Where it does something other than the brief asks:

- The text runs in columns that each hold the whole résumé, not in lines across the sheet. The reason is under "How the sheet is filled".
- Repeats fill the figure in full ink, not only the ground in the pale tint. Otherwise a short résumé would have no figure.
- The type is 4px at most, where the brief allows 5.
- The lens opens at 4×, not 8×. Type of 4px at 8× is 32px high, and eleven letters fill the glass; at 4× it shows a readable line.
- Big Shoulders Display is no longer offered under that name. It is the large optical size of Big Shoulders, which is used here.
- A strip of pale ground lies above the figure, deep enough that the lens, resting on the first line of About, does not cover the name.

What is missing:

- The section names, the key and the buttons are in English whatever the language of the résumé.
- For right-to-left résumés the sheet, its lines and its columns run from the right, but the key and the buttons stay on the sides they have.
- The lens does not follow a finger; on touch screens a tap goes straight to reading size.
- The browser's own search finds a word once for every column it stands in.
