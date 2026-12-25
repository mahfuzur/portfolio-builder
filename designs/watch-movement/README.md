# Watch Movement

The back of a mechanical watch on a pale bench mat, seen through its glass. The person's name is engraved round the rim. Scrolling winds it: the wheels turn, the balance swings, and the whole movement goes round a sixth at a time to bring the next part of the résumé under a fixed blued pointer, with its note on the card beside. Full brief: [161-watch-movement](../../briefs/161-watch-movement.md).

## What a visitor does

- Scrolls. Nothing moves until then. Slowly, the balance swings and the train creeps after it, half a tooth at a time; harder, the movement goes over the top and drops into the next notch. Stopping between two notches lets the click spring pull it back to the nearer one.
- Presses a name on the scale beside the watch (on a phone, a mark in the row under it), or any part of the watch itself, to turn it there.
- Chooses a job, project, skill group or course on a card. Its sector, tooth, bridge or screw is lit, and the calendar, the chronograph or the winding wheels bring it round to the pointer in nine clicks. Pressing the part on the watch does the same.

By keyboard: the arrow, `Page` and space keys read the open card to its end and then turn the movement one place; `Home` and `End` go to the first and last; `Tab` goes through the marks and every link, and turns the movement to the card it enters. An address can name a place: `#projects`.

## What each part stands for

| Part | Comes from | Missing when |
| :--- | :--- | :--- |
| Rim, top | `basics.name`, parted at a space so the pointer stands between two words | the name is not in Latin letters: it is then set above the watch or card |
| Rim, foot (the serial line) | `basics.email`, else the host of `basics.url` or of the first profile | there is none, or the name is one word and takes that place |
| Largest bridge | the first of `label`, latest position, first sentence of `summary`, place that is at most 48 Latin letters | none is |
| Balance wheel | About: `label`, place, `summary`, `extras` and `interests` | never: with only a name, the card shows the name and latest job |
| Calendar ring | `work`: one sector per job, as wide as the years it lasted, a tick for each new year, oldest first going clockwise | there is no work |
| Chronograph wheel | `projects`: one tall tooth each, low stubs in the empty places. Thirty to a wheel; the next thirty stand on a second, smaller wheel | there are none |
| Rubies in gold settings | `skills`: one ruby per keyword, one finger bridge per group | there are none |
| Blued screws on the ratchet wheel | `education`: one per course, twelve at most | there is none |
| Crown | `basics.email`, `basics.url`, `basics.profiles` | the crown stays, as part of the case, without a card |

Everything else is only the machine. Plain rubies in steel are bearings, the screws round the edge hold the plate, and the size and speed of a wheel follow from its number of teeth. They rate nothing. It is an invented movement, with no maker's name, number or claim on it, and it does not tell the time.

- A missing part leaves a plain striped bridge in its place, and the scroll is shorter by one stretch.
- The chosen job's sector takes at least 64 degrees, so a thin one widens under the pointer. Jobs with no dates count as average ones and carry no year. Gaps between jobs are not drawn.
- Twenty-one rubies are dealt round the first six groups in turn. Further skills are on the card with no ruby beside them.
- When the name or summary is in a right-to-left script the card lies on the left, the scale on the right and the movement turns the other way.

## How it runs

One number, how far the page has been wound, sets the angle of every part. All meshing wheels are cut to one tooth size; their places and phases are worked out from their tooth counts (`geometry.js`, `engine.js`), so the ratios are true: 38.7 turns of the escape wheel to one of the great wheel. Nothing is redrawn while the page stands still.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts the movement has. Their order is fixed. A part left out becomes a plain bridge. |
| `wind` | `30` to `200` | How far to scroll for one sixth of a turn, in hundredths of the window's height. `50` unless set. |
| `colors.mat`, `brass`, `steel`, `plate`, `ruby`, `screw` | a hex colour, `#rgb` or `#rrggbb` | The bench mat, the wheels, the bridges and case, the plate beneath, the jewels, the blued screws and pointer (also links and marks). Every lighter and darker shade is mixed from these. |

Fonts: Cinzel and EB Garamond, with Noto Serif and its Arabic, Hebrew, Devanagari and Bengali companions for those scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** scale, watch and card side by side. The watch is 70 percent of the window's height, or half the window's width where that is less (640px at 1280 by 960). A steel rod runs from the pointer to the clip holding the card.
- **Tablet (820px):** the watch above with its scale at the side, the rod bent round and down to a wide card with its heading in a column of its own.
- **Phone (390px):** the watch fills the width, six drawn marks lie under it, and the card takes the lower half. Text in the cards is 16px or larger.

## Without motion, without scripts

With reduced motion no wheel turns: the movement is redrawn in its new position at each part. Without scripts the still drawing stands beside or above the cards, which follow one another in full with everything open. Screen readers get the cards as headed sections and skip the drawing.

## Not done yet

- The engraving on the watch is small on a phone (the bridge names are about 10px). It repeats what the cards say in full size.
- The marks are links styled as marks, not buttons, so that they also work without scripts.
- Section names, and the word "in" between a degree and its subject, are in English only.
- More than sixty projects, twelve courses or six skill groups have no part of their own on the watch; the cards list them all.
