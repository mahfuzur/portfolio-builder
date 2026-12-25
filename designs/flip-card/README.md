# Flip Card

One business card in the middle of a dark green desk, and nothing else. It turns over, opens like a booklet and folds on as a concertina, and every face it shows is the size of a card. The page never scrolls and the card never grows. Full brief: [193-flip-card](../../briefs/193-flip-card.md).

## What a visitor does

- **Watches it land.** The card is tossed on to the desk, half a turn in the air, and comes down face up.
- **Turns it over** by pressing the middle. The back has the ways to reach the person, beside their initials pressed into the paper.
- **Presses a folded corner.** The word beside it says what lies behind: "Work" opens the booklet, "Skills" folds the concertina on. Half way through that fold all four inside faces stand in a zigzag. "Front" closes it again.
- **Presses an orange corner**, marked "2 of 4", when a face has more to say. That panel spins about its own middle and shows the next one. The last one leads back to the first.
- **Presses an underlined job or project** to spin straight to the face that tells it. The heading of a later face goes back to the first.
- **Presses the desk** to close the card.

| Key | |
| :--- | :--- |
| Right or down, left or up | the next or the previous face, continuations included |
| Home, End | the first or the last face |
| Escape | back to the front |
| Tab, Enter | to a corner, line or link, and press it |

The face the keyboard is on has a thin orange frame, open at the corners.

## What it shows

| Face | Comes from | Left out when |
| :--- | :--- | :--- |
| Front | `basics.name`; `basics.label`, or else the newest job; the first sentence of `basics.summary` | never; each line when it is empty |
| Front, continued | the rest of `summary`, `extras.why`, `how`, `outside`, `interests`, `next` | all are empty |
| Inside left | `work`: four jobs to a face, a line each. Behind them a face or more for every job with a `summary`, `highlights` or `url` | there are no jobs |
| Inside right | `projects`, then `extras.sideProject`: three to a face, the title and the opening of the description. Behind them the whole description, `highlights`, `keywords` and `url` | there are none |
| First concertina face | `skills`: three columns of words, or running lines on a narrow card. Groups without keywords share one column | there are none |
| Second concertina face | `education` | there is none |
| Back | `basics.email`, `basics.url`, `basics.profiles`, `basics.location` | all are empty. The back then has only the initials, and no corner leads to it |

A missing section has no face and no corner, and the others move up. With an odd number of inside faces, the initials are pressed into the one that is left over. With none, it is an ordinary two-sided card.

**How the text is made to fit.** A face carries at most 50 words of running text. `paginate.js` measures every line in the card's own type and deals the text out, breaking after a sentence where it can, so a long résumé gets more faces and never smaller type. A long name steps down through three sizes, then takes two lines (a very long one steps down further). A first sentence that does not fit is shortened on the front and given in full on the next face. Reading text is 17px or more; only the small capitals are 12 to 15px.

**Other scripts.** Letters outside the Latin alphabet are set in the visitor's own system serif. A résumé written mostly right to left puts the hinge on the right and mirrors the corners, the turns and the arrow keys.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are printed. The order of the faces is fixed. Without `about` the front has only the name and role. |
| `details` | `true` or `false` | `false` keeps jobs and projects to their one line each, as spare as a card gets. |
| `labels` | an object with any of `about`, `experience`, `projects`, `skills`, `education`, `contact`, `front`, `why`, `how`, `outside`, `next` | The words on the corners and headings, for example `{ "experience": "Jobs" }`. Keep them short. |
| `colors.desk`, `card`, `ink`, `edge`, `quiet` | a hex colour | The desk, the paper, the text, the painted edge with the orange corners and lines, and the quieter text. The light and shade on the paper follow its colour; a pale paper works best. |

Fonts: EB Garamond and Jost (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the card is 520 by 300px and opens side by side.
- **Tablet (820px):** a larger card, about 620 by 360px, with larger type. Two would not fit side by side, so it opens top and bottom like a tent card.
- **Phone (390px):** the card stands upright at 86 percent of the width and opens top and bottom along its short edge. Its height is half the screen, so both open faces are always in view and nothing scrolls. Corners are 48px high.

A window too small even for that (about 300px high, or a page magnified four times) gets the plain page below.

## Without motion, without scripts

With reduced motion there is no toss, and faces change with a 150ms cross-fade. Without scripts every face lies in a column, each as its own card, with all of the text. If the scripts fail to start, the same column appears after a few seconds.

## Not done yet

- "2 of 4", "continued", "Email" and "Web" are English and cannot be changed in the settings.
- On a phone the upright card is nearer to square than a real business card (334 by 408px on a 390 by 844 screen), because two of them have to fit one above the other.
