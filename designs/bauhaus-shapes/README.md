# Bauhaus Shapes

A poster of loose shapes on a cream sheet: a blue circle, a red square, yellow triangles, black bars, a grey half-circle and a small red dial. Each is a section of the résumé, printed at an angle. The visitor picks a shape up, turns it, and reads it when its words come level. Full brief: [044-bauhaus-shapes](../../briefs/044-bauhaus-shapes.md).

## What a visitor does

- **Moves a shape** by dragging its middle.
- **Turns a shape** by dragging its edge, turning the scroll wheel over it, or pressing R (Shift and R turns it back). Let go in mid-swing and it spins on, slows, and locks into a notch, one every 15 degrees. Large shapes are slower than small ones.
- **Reads it.** When the lettering is level, a panel opens beside the shape, on the clearest part of the sheet. A click turns a shape level at once; the next click turns it to its next side.
- **Turns the square through a career.** One job to a side, the newest first. Five jobs make a pentagon, six a hexagon.
- **Turns the dial** to point at a link, or uses the link itself.
- **Composes.** The button on the name bar, or Escape, puts everything back.

On touch screens a tap turns a shape one step. A long press picks it up; where the poster fits the screen it can also be dragged straight away. Keyboard: Tab to a shape, Enter turns it one step, the arrow keys move it, R turns it one notch.

## What it shows

| Shape | Comes from | Left out when |
| :--- | :--- | :--- |
| Name bar | `basics.name`; beside it the first sentence of `basics.summary`, or of `extras.why` or `extras.how` | never; the sentence when all are empty |
| Small print, top left | `basics.label`, `basics.location` | both are empty |
| Blue circle | `basics.summary` under the black mark; `extras.why`, `how`, `outside` with `interests`, and `next` around the rim | all are empty |
| Red square or polygon | `work`, one job to a side, up to eight. With more than eight, the seven newest and a side marked "earlier" that lists the others | there are no jobs |
| Yellow triangles | `projects`, then `extras.sideProject`, three to a triangle. Five triangles at most; the last side then lists the rest | there are none |
| Black bars | `skills`, one group to a bar. With more than five, the fifth lists the rest | there are no skills |
| Grey half-circle | `education`: the newest school on its straight edge, all of them in its panel | there are no schools |
| Red dial | `basics.email`, `basics.url`, `basics.profiles`. With more than six, the sixth place lists the rest | there are no links |

A panel says at most about 90 words; "read on" gives the rest. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `opening` | `"turn"` or `"still"` | `"still"` leaves out the one turn all shapes make when the page opens. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which shapes there are. The poster is composed for what is left. |
| `colors.sheet`, `red`, `blue`, `yellow`, `black`, `grey` | a six-digit hex colour | The paper and the five inks. Lettering is in the sheet colour on red, blue and black, and in black on yellow and grey, so keep those pairs apart. |

## Fonts

Jost, 400 and 700. Noto Sans, with its Arabic, Hebrew, Devanagari and Bengali families, for scripts Jost lacks. All are open licensed, loaded at build time and served from your own site. Chinese, Japanese and Korean use the reader's own system font.

## Widths

- **Desktop (1280px):** one poster the size of the window, no scrolling. Panels open beside their shapes.
- **Tablet (820px):** a composition of its own for an upright sheet, also without scrolling. A shape moves aside when its panel needs the room.
- **Phone (390px):** a tall sheet that scrolls, the sentence at its head and the name bar held at the foot of the screen. Panels take the full width, under or over their shape.

A name in a right-to-left script mirrors the poster and the direction of turning.

## Other ways of seeing it

With reduced motion the shapes change angle at once and the opening turn is left out. All text is in the page whatever the angles; moving the keyboard to a link in a closed panel turns that shape level. Without scripts the poster stands still and every section follows below it as plain text.

## How it is made

`content.js` turns the résumé into shapes and their sides, `compose.js` places them for the three formats, `geometry.js` holds the outlines and fits the lettering, `turn.js` is the turning and locking, and `place.js` finds a panel its place. The inks are multiplied, so two shapes that overlap make a third colour. The lettering is a separate layer, so it stays legible there.

## Not done yet

- Long job titles and project names are cut short on their side. The panel has them in full.
- With one to three jobs the shape is still a square, and the sides left over are blank.
- With five skill groups, four or five triangles and many links at once the poster is crowded, and some lettering is partly covered until its shape is picked up.
- The section words, hints and buttons are in English whatever language the résumé is in.
