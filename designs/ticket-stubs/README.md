# Ticket Stubs

A loose pile of kept tickets on a dark table. The visitor swipes the top one aside, tears the stub off any ticket to turn it over and read its back, and collects the stubs in a row along the bottom. Full brief: [037-ticket-stubs](../../briefs/037-ticket-stubs.md).

## What it shows

| Ticket | Comes from | Left out when |
| :--- | :--- | :--- |
| Admit One | front: `basics.name`, `basics.label`, `basics.location` and the first sentence of `basics.summary` (or of `extras.why` or `extras.how`). Back: the rest of the summary, `extras.why`, `how` and `outside` (or `interests`), and links into the pile | never |
| Boarding passes | one per job, from the previous role to this one. The oldest job leaves from the course finished before it began, if the dates show one. Back: `summary`, `highlights` as numbered clauses, `url`, and the job that came after | there are no jobs |
| Concert tickets | one per project, and one for `extras.sideProject`. The first keyword is the setting, the next three are the support. Back: `description`, `highlights`, `url` | there are no projects |
| Roll tickets | a strip of one small ticket per skill, coloured by group, twelve to a strip at most. Back: the groups in full | there are no skills |
| Term pass | one per qualification, with its dates as the validity. Back: `url` and the first job after it | there is no education |
| Open return | the email, website and profiles as destinations, each a link. Back: `extras.next` | there is nothing to link to; `extras.next` then moves to the Admit One |
| Bundle | the oldest jobs under a rubber band | the pile is within `bundleOver` |

Emblems, waves and posters are invented patterns picked by a ticket's number. The three-letter codes on stubs are taken from the employers' names, and the bars spell the start of the name on the ticket. The numbers on tickets are their place in the pile, and those on roll tickets their place on the strip. Everything else comes from the résumé: there is no invented seat, gate or price.

## Using it

| | |
| :--- | :--- |
| Mouse | Drag the top ticket left, or click it, to move on. Drag right, or click the seen pile, to bring one back. Click the stub, or drag it away from the holes, to tear. Click a stub in the row to go back to its ticket. |
| Touch | Swipe left and right. Pull the stub away from the ticket, or tap it: sideways on a tablet, downwards on a phone. |
| Keyboard | Right and Left go through the pile, Home and End to its ends. T or Enter tears, and turns a torn ticket over. Up and Down scroll a long back. |

The three buttons under the pile do the same.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `work`, `projects`, `skills`, `education`, `contact` | Which tickets are in the pile, and their order. The Admit One is always on top. |
| `bundleOver` | a whole number above 1 | The most tickets in the pile. Past it, the oldest jobs are bound into one. |
| `opening` | `true` or `false` | Whether the first four tickets are slapped down when the page opens. |
| `colors.table`, `colors.cream`, `colors.blue`, `colors.orange`, `colors.green`, `colors.ink` | a hex colour | The table, the card, boarding passes, concert tickets, term passes, the black print. |
| `labels.<word>` | a short text | Replaces a word the design prints itself, for another language. The names are in `WORDS` at the top of `tickets.js`; `months` takes twelve short names with spaces between. |

Fonts: Big Shoulders, Overpass Mono, Libre Barcode 39 and, for Greek and Cyrillic headlines, Noto Sans at its condensed width (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the pile lies in the middle until the first ticket is moved. Then the two piles share the table, seen on the left. On a very wide screen the unseen pile stays in the middle.
- **Tablet (820px):** larger tickets, still lying down, with the seen pile to the upper left and the unseen pile below it.
- **Phone (390px):** tickets stand upright and fill the width, stub at the bottom. The seen pile is a sliver at the left edge. On a very short screen the whole ticket is drawn smaller.

Without scripts, or if they fail to load, every ticket is laid out in one list, front and back. With reduced motion, tickets change place and turn over at once.

## Not done yet

- Google Fonts now offers Big Shoulders Display as the largest optical size of Big Shoulders, so that is what is loaded.
- Noto Sans Condensed covers Greek and Cyrillic here. Chinese, Japanese, Korean, Hebrew and Arabic use the visitor's own Noto or system font, which may not be condensed.
- At 1280px the unseen pile is right of centre once a second pile exists: two tickets of this size do not fit beside a centred one.
- Tickets are 520 to 660px wide on a desktop, not a fixed 520px, so that the backs hold 120 words at a readable size.
- A concert ticket's setting is the project's first keyword, because a résumé has no field for a project's place.
- Bars are left out on a ticket whose name has no Latin letters or digits and no date.
