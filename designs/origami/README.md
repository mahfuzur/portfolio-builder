# Origami

One square of paper on a pale ground. It arrives flat with the name on it, folds itself into a crane, and turns into another model for every section. The visitor unfolds them. Full brief: [035-origami](../../briefs/035-origami.md).

## What a visitor does

- **Watches the first fold.** The name sheet becomes a crane, eleven folds in four seconds.
- **Unfolds a model.** Press it, press Space or the Unfold button, or pull a flap outward. Each press opens one step, six or seven in all, until the sheet is flat and its text can be read between the creases. "Open it flat" does the rest at once.
- **Folds it again.** The page that was just read turns back into the model, print and all.
- **Turns the sheet over.** A small coloured corner after the last word means there is more. Press that part and the coloured reverse carries the whole entry with its link.
- **Scrolls on.** The sheet opens and folds itself into the next model on the way. The words along the top go straight to one.

Keyboard: Space unfolds and, on a flat sheet, goes on to the next model. Shift and Space refolds. Page Down and Page Up change model, Home and End go to the first and last, Escape turns a sheet back. Tabbing to something printed on a folded sheet opens that sheet.

## What it shows

| Model | Comes from | Left out when |
| :--- | :--- | :--- |
| The first sheet | `basics.name` and the first sentence of `basics.summary`, or else `label`, or else `location` | never |
| Crane | `basics.summary` in the central diamond; `extras.why`, `how`, `outside` (or `interests`) and `next` in the four corners | never; each text when it is empty |
| Boat | `work`, one job to a band, newest at the top. Six jobs to a boat, then another boat. With three jobs or fewer each takes two or more bands, for its summary and highlights | there are no jobs |
| Box | `projects`, one to a square, nine to a box, then another box. With three or fewer each takes a column: name, description, first highlight | there are no projects |
| Paper chooser | `skills`, a group under each of four flaps, then another chooser. A flap left over holds `extras.sideProject`, and the next one `interests` if they are not on the crane | there are no skills |
| House | `education`: the newest school in the roof, its degree and years on the wall, older ones on the floors below. Three to a house, then another | there are no schools |
| Envelope | `basics.email`, `basics.url`, `basics.profiles`, six to an envelope, and `location` on the flap | there are no links |

When the chooser has no free flap, or there is no chooser, the side project goes in the box after the projects. `basics.image` is not used.

Text that does not fit shrinks to 15px, is then cut short, and is given in full on the reverse. If even that is too long, the reverse scrolls.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"folded"` or `"flat"` | `"flat"` opens every sheet from the start and leaves out the opening fold. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which models there are, and their order. The crane is always first because it carries the name; without `about` it leaves out the four corners. |
| `colors.vermilion`, `indigo`, `moss` | a six-digit hex colour | The papers. The chooser, the house and the envelope are tints of these three, and the reverse of a sheet is darkened until it can be read. |
| `colors.ground`, `paper`, `ink` | a six-digit hex colour | The table, the white face, and the writing and creases. |

## Fonts

Shippori Mincho for the name and titles, Klee One for what is printed, and Noto Sans (with its Arabic, Hebrew and Bengali families) for scripts those lack. All are open licensed, loaded at build time and served from your own site. Chinese, Japanese and Korean use the reader's own system font.

## Widths

- **Desktop (1280px):** the sheet is up to 660px, title on the left under it and controls on the right. "Open every sheet" sits in the corner.
- **Tablet (820px):** a 700px sheet that nearly fills the width, larger print, title and controls on the edges of the paper.
- **Phone (390px):** a 358px sheet with title and controls centred under it. The writing is 15 to 16px and longer texts are cut short sooner. A flap is pulled sideways, so that a vertical swipe still scrolls.

## Other ways of seeing it

With reduced motion the model and the flat sheet swap with no steps between, and nothing folds by itself. Without scripts every sheet is shown flat, in order, with its full text under it; there the print on a phone's sheet ends early where it does not fit. A name in a right-to-left script mirrors the models, their folding and the sheet's regions.

## How it is made

`fold.js` is a sheet that can be folded flat: every fold cuts the paper along a line, mirrors one side and puts it on another layer. The crease patterns are not drawn, they are what those cuts leave. `models.js` holds the six folding sequences; the crane is the traditional one. `content.js` decides what is printed where, `fit.js` makes it fit, `paper.js` paints the sheet and carries the printed words along with the folds.

## Not done yet

- The crane has eleven folds but opens in six presses, neck and tail together for instance, to stay within the five to seven steps the brief asks for.
- Text that is cut short on the sheet is still read out in full by a screen reader, except a line that found no room at all, which is only on the reverse.
- Crease lines cross some regions, mostly on the crane and the chooser. They are interrupted under the writing there.
- The titles, section names and buttons are in English whatever language the résumé is in.
