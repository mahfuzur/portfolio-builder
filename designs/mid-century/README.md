# Mid-Century

A living room from about 1958, taken apart and laid on a cream page. Every picture is printed a little out of register, its colour slipped sideways from its ink line, until the visitor comes near. Full brief: [047-mid-century](../../briefs/047-mid-century.md).

## What a visitor does

- **Reads the clock.** Coloured shapes float in from the edges and the hands of a starburst clock turn from twelve to the visitor's own local time.
- **Brings pictures into register.** As the pointer comes near a picture, its colour slides the last six pixels under the line. The picture leans toward the pointer, and lamps light, coffee steams and the telephone rings. It stays aligned afterwards, so what has been looked at is crisp and the rest is still slipped.
- **Reads the story.** At the picture, its story appears in the text beside it and closes when the pointer leaves. A click holds it open (a red bar marks it), and Escape closes every open story.
- **Opens the shelf unit.** Each project stands on a shelf over a cabinet. Pointing at it lifts the object and slides the door away from its story and link.

With no pointer, the part that crosses the middle of the screen behaves as pointed at, and a tap holds it. A framed picture waits for the tap before its card opens. Tab moves from picture to picture and opens each one.

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| First screen | `basics.name`, the first sentence of `basics.summary` (36 words at most), `label`, `location` | never; each line when it is empty |
| hello | An armchair and lamp with the rest of the summary; `extras.why` is its story. A plant on thin legs with `extras.how` | there is nothing left to say |
| worked | `work`: role, employer and years always shown, `summary` and `highlights` as the story. Eight jobs get a full picture, or nine when there are exactly nine; later ones are small framed pictures, four across, with the story on a card | there are no jobs |
| made | `projects`, one to a shelf, with description, highlights, keywords and link behind the door | there are no projects |
| handy | `skills` as a hanging mobile: an arm for each group, five shapes at most, then another arm. Groups with no keywords share one arm | there are no skills |
| learned | `education`: a pennant and a framed certificate, with course, place and years | there are no schools |
| home | A coffee pot with `interests` and `extras.outside`, a cactus with `extras.sideProject`, a signpost with `extras.next` | all are empty |
| ring | A telephone and a notepad: `email`, `url`, `profiles` | there are no links |

A story shows 70 words. Anything longer is under "Read the rest", so nothing is lost. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `home`, `contact` | Which sections there are, and their order. |
| `jobs` | employer name → a kind of work, or one object | Which object stands for a job. |
| `projects` | project name → the same | Which object stands on its shelf. |
| `words` | section → a word | The script word over each section. |
| `colors` | `cream`, `mustard`, `teal`, `walnut`, `tomato`, `ink`: a hex colour | The six inks. Keep dark writing readable on `cream` and `mustard`. |

Each kind of work has three objects, given out in turn:

| Kind | Objects |
| :--- | :--- |
| `desk` | `typewriter`, `desklamp`, `pencils` |
| `ward` | `doctorbag`, `stethoscope`, `medicine` |
| `classroom` | `globe`, `chalkboard`, `books` |
| `workshop` | `toolbox`, `hammer`, `saw` |
| `kitchen` | `mixingbowl`, `stockpot`, `coffeepot` |
| `road` | `van`, `suitcase`, `signpost` |
| `studio` | `drafting`, `easel`, `camera` |
| `shop` | `till`, `scales`, `shoppingbag` |

A job or project with no setting gets a thing of the house (`tablelamp`, `radio`, `vase`, `teacup`, `records`, `fruitbowl`, `candles`, `windowplant`), which says nothing about the work. Those names, and `plant`, can be chosen too. Jobs are matched by name, so a setting never lands on another person's job. Unknown names and values are ignored.

## Fonts

Outfit for headings and text, Yellowtail for the script word of each section. Noto Sans, with its Arabic, Hebrew, Bengali and Devanagari families, writes scripts those two lack. All are open licensed, loaded at build time and served from your own site. Chinese, Japanese and Korean use the reader's own system font.

## Widths

- **Desktop (1280px):** twelve columns. Text takes five and starts at column two, four or six in turn, with the picture on the free side. The shelf unit is three wide.
- **Tablet (820px):** the clock moves above the name, text and picture share the width with a smaller stagger, and the shelf unit is two wide.
- **Phone (390px):** blocks step in by 24px in turn with a 160px picture on the other side and the story below. The shelf unit is one tall column, the mobile's shapes hang left and right of one thread, and framed pictures are two across.

## Other ways of seeing it

With reduced motion nothing floats, every picture is in register from the start and the second hand is gone. Without scripts every story is printed in its place, the cabinet doors are off and the clock has no hands. A résumé mostly in a right-to-left script mirrors the page. In non-Latin scripts the script word becomes a bold one in Noto Sans.

## How it is made

`objects.js` holds the drawings as plain paths, each marked as colour, ink or both. `brush.js` turns an ink path into a line of uneven weight, the same on the server and in the browser. `register.js` watches the pointer, the focus or the middle of the screen and writes to the elements directly. `model.js` decides what is said where. The dry-brush edge of the large shapes is an SVG turbulence mask in `Picture.jsx`.

## Not done yet

- On a phone the framed pictures are two across, not four: at four, the text under them would be too small to read.
- Objects on the shelves stand still: they lift when pointed at, but do not drift as the other pictures do.
- On touch screens a story stays until it has left the screen, not only while it is nearest the middle, so that it is not taken away while being read.
- The first screen has a row of plain links to the sections. The brief's only navigation is hover, which does not help on a long page.
- On touch screens, shelves or frames that sit side by side come into register together, since they reach the middle together.
- The section names, headings such as "How I work" and the hint are in English whatever language the résumé is in. Only the script words can be changed.
