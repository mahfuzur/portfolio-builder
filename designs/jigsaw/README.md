# Jigsaw

An oak table seen from above, covered in loose die-cut pieces. In the middle twelve are already joined and show the person's name. Every other part of the résumé is a cluster of its own, with its own colour on the cut edge, and its picture and words come together as the pieces are fitted. Full brief: [101-jigsaw](../../briefs/101-jigsaw.md).

## What a visitor does

- Drags a piece towards its neighbour. Let go within 14px and it jumps the rest and clicks in. Joined pieces move as one.
- Or presses a piece and then its gap. By keyboard: Tab to a piece, Enter to fit it.
- Or presses **Finish this** on a cluster's slip, or **Finish all** on the box lid.
- Drags the bare wood, scrolls or uses the arrow keys to move about; presses a part of the lid picture to go there; pinches or holds Ctrl while scrolling to zoom.
- When everything is fitted, the clusters slide together into the one framed picture on the lid. **Break it up** starts again.

There is no clock, no score and no count of what is left. Contact details are readable from the start.

## What it shows

| On the table | Comes from | Left out when |
| :--- | :--- | :--- |
| Starter block, twelve pieces, or twenty for a long name | `basics.name`, `basics.label`, `basics.location`, first sentence of `basics.summary` | never (its empty lines are) |
| About, four pieces that join on to it | the rest of `basics.summary`, then `extras.why` | both are empty |
| Experience, a row of pieces for each job; the lamp's cord runs through them all | the five newest in `work` | there is no work |
| Earlier work, already joined | the rest of `work`; what was done there opens on a plain sheet | there are five jobs or fewer |
| A puzzle of four pieces for each project | the first six in `projects` | there are none |
| The dark straight-edged border, one skill to a piece | `skills[].keywords`, or the group's name when it has none; 24 at most | there are none |
| Education, in a corner, three pieces for each | the first four in `education` | there is none |
| Also in the picture | `extras.how`, `extras.outside` (or `interests`), `extras.next`, `extras.sideProject` | all are empty |
| Label on the side of the lid | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Notes on the lid | projects, skills and courses beyond the numbers above | there are none |

Text that is too long for its pieces ends in **Read the rest**, which opens it in full on a plain sheet.

The pictures (a hillside, a desk, a row of houses, a shelf) are drawn by the program from the person's name, so they stay the same from visit to visit and show nothing about anyone.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"loose"` or `"finished"` | `"finished"` opens with every cluster assembled. The visitor can push them together and break them up. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts are cut. Remove one to hide it. Their places on the table are worked out from their size, so the order here changes nothing. |
| `colors.oak`, `colors.face`, `colors.ink`, `colors.coral`, `colors.teal`, `colors.mustard` | a hex colour, `#rgb` or `#rrggbb` | The table, the card, and the four printing inks. The tints and overprints are mixed from these. |

Fonts: Fraunces, Nunito and Patrick Hand (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the lid is propped at the upper right, picture above, notes under it, contact label on its side.
- **Tablet (820px):** narrower clusters, and the lid lies along the lower edge. Pieces are still dragged.
- **Phone (390px):** clusters are cut into fewer pieces. Each has a tray of outlined gaps with its loose pieces beside or below it, fitted with two taps. A completed cluster comes up to reading size. The lid is seen from the side, with the email address and a row of section buttons.

Without scripts the page is the finished picture in one column. With reduced motion pieces are placed without the jump and the starter block is complete from the first moment.

## How it is cut

`plan.js` measures the texts in the browser, lays the finished picture out as rectangles that tile it exactly, and `cut.js` draws one curve for every stretch two of them share. Both neighbours are cut along that curve, so a piece has exactly one place, and the finished clusters interlock with each other too. In right-to-left scripts the whole picture is mirrored before it is cut.

## Not done yet

- The border is only as long as the skills fill. Up to about eleven skills make the top edge, more add the lower edge, and from twenty it goes all the way round. The brief can be read as asking for a full frame every time, which would mean many blank pieces.
- A piece lying askew is given 12px more than the brief's 14px, because no edge of it lines up while it is turned.
- Finished clusters cannot be dragged, so that their text can be selected. They join each other when the last one is complete and the visitor presses **Push together**.
- A phone cluster can have more than six pieces: the border has one for each skill, and more than one course adds three each.
- A job with more than 30 words to tell is cut into three pieces, not two.
- The brief's table has no place for how the person works, life outside work, what they want next and a side project. They have a cluster of their own, Also in the picture.
- On a phone the side of the lid shows the first contact. The others are one tap away, on the lid.
- The page's own words (Experience, Finish this and so on) are in English.
- Scripts the three typefaces lack are set in the visitor's own fonts.
