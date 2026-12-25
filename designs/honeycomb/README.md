# Honeycomb

Pale wax on a dark hive wall. The middle of the comb is sealed over and bears the person's name; around it hang clusters of six-sided cells, and between them only the thin outline of comb nobody has built. Rest on a cell and the wax round it warms, honey rises inside, and a wax card spreads out from its edge. What has been read stays full. Full brief: [184-honeycomb](../../briefs/184-honeycomb.md).

## What a full cell means

One thing only: **this visitor has opened it**. Every job, project, course and note starts empty, for everyone, and fills when it is read. Nothing on the comb measures the person. There is no scale, level or count, and no cell is larger or fuller because something matters more. The outline between clusters is the same background everywhere: it does not mark the place of a missing section, and nothing on the page says that something could be there.

Three kinds of cell are never empty, because there is nothing in them to open:

- **Skills** are small and sealed. Their word is on the lid.
- **Contact** cells are full from the start, and each is a link.
- **Captions** are solid wax with the word pressed in.

## What decides where a cell sits

All cells lie on one lattice, so the six around a cell are really its neighbours. `layout.js` works the plan out from the résumé alone; the same résumé always gives the same comb.

| Cluster | Where it goes |
| :--- | :--- |
| The cap | In the middle near the top: 13 cells sealed as one, or 19 when there is more to say. On a phone seven, ten or twelve. |
| Notes about the person | Against the edge of the cap: they continue what it says. |
| Experience | The newest job in the centre and the older ones wound round it in a spiral, in the order of the résumé. It hangs under the cap, or beside it from seven jobs on. |
| Projects | Each on a side of the job it began in, and the wall between the two is laid in amber. A project cell also carries a small wax stud. |
| Projects of no known job | Beside the other projects, away from the jobs. When no project has a job, they are a cluster of their own. |
| Education | Near the top edge. |
| Skills | One small cluster for each group of the résumé, wherever there is room between the others, the largest group first. |
| Contact | A row along the bottom. |

**Which job a project belongs to** is the one named in the `grewFrom` setting; or else the job whose text names the project, or that the project's text names; or else the job under way in the month the project began (a bare year counts as July). The card says which it was: "Grew from the work at", or only "Begun during the years at". A project with none of these is not put against any job.

A job takes four projects on its own sides at most. Any more go to the nearest free cells, and the card still names them.

## What it shows

| On the comb | Comes from | Left out when |
| :--- | :--- | :--- |
| The cap | `basics.name`, `label`, `location`, the first sentence of `summary` | each when it is empty |
| Under the cap | the rest of `summary` | there is no more; then the cap does not lift |
| Notes | `extras.why`, `how`, `outside` with `interests`, `next` | each when it is empty |
| Experience | `work` | there are no jobs |
| Projects | `projects`, then `extras.sideProject` | there are none |
| Skills | `skills`, a cluster for each group. Groups without keywords share one | there are none |
| Education | `education` | there is none |
| Contact | `basics.email`, `url`, `profiles` | there are none |

Labels take two lines of fourteen letters and are cut at the end of a word; labels in other scripts take one line. The card always has the whole title. `basics.image` is not used, as the brief asks.

A section shows 18 cells (education three) and then a cell that builds another ring of up to 18 when it is touched.

## What a visitor does

- **Rests on a cell.** The cell warms most, the six around it a little, and a job and its projects warm together with an amber edge, wherever they are. The card stays while the pointer is on the cell or on the card. In its first third of a second it lets the pointer through, so a hand can sweep along a row.
- **Clicks** to pin the card. Escape, a second click, the cross or a click on the wall lets it go.
- **Follows a project to its job** and back, by the names at the foot of the card.
- **Finishes a cluster.** When its last cell has been read and let go, pale lids grow over the whole cluster in the order it was read. A capped cell still opens. Cells behind a "more" cell count, so a long section is capped only when all of it has been read.
- **Looks under the cap.** Resting on it thins the wax; the button does the same for keyboard and touch.
- **Taps**, on a phone or tablet. On a phone the card is a sheet from the bottom, and the comb moves so that the tapped cell stays in sight.
- **Uses the keyboard.** Tab goes from cluster to cluster, through any links on the open card. Arrow keys go to the nearest cell in that direction. Focus fills a cell just as resting on it does. Enter pins, Escape closes.

Screen readers get each cluster as a list under its heading. With reduced motion, honey, cards and lids are there at once. Without scripts the page is plain lists on wax with every text written out.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts there are. Their places are fixed. Without `about` the cap has the name, title and place only. |
| `labels.<section>` | a short text | What is pressed into that section's caption. |
| `grewFrom` | an object: `{ "Project name": "Employer name" }` | Sets a project against that job. An employer that is not in the résumé, such as `""`, sets it against none. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` follows the script of the name, title and summary. From right to left the spiral winds the other way and cards open leftward. |
| `colors.wall`, `wax`, `warm`, `honey`, `amber`, `cap` | a hex colour, `#rgb` or `#rrggbb` | The hive wall (also the ink), and the five waxes. Every shade on the comb is mixed from these. |

Fonts: Bricolage Grotesque and Source Serif 4 (SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Widths

- **Desktop (1280px):** a field eleven cells wide, 115px each. They grow with the window up to 150px, and the outline goes on to both edges.
- **Tablet (820px):** seven cells wide, with a plan of its own: skills and education go round and below the work.
- **Phone (390px):** three cells across, 124px each, in rows of three and two. There is no room for a spiral, so a cluster is wound to and fro down the strip with the newest first, and a project still touches its job where it can.

## Cheap to draw

Every cell is a few references to one set of shapes: a wall, six irregular openings, one body of honey. There are no filters, canvases or pictures. Honey moves by transform, warmth by opacity, and nothing runs while nobody touches the comb. The unbuilt outline is one repeating background.

## Departures from the brief

- The notes about the person (why, how, outside, next) are cells against the cap. The brief has only the summary there, and these texts would otherwise have no place.
- A skill too long for a small cell gets a whole one, so that all of it can be read without a card.
- An address too long for a contact cell is cut there. It is given in full to screen readers and, from 700px up, on a slip under the cell on hover or keyboard focus. Tapping follows the link.

## Not done yet

- On a phone an address that is cut in its contact cell has no place where it can be seen whole; the link itself is complete.
- What has been read is not remembered once the page is closed.
- The design's own words ("Rest on a cell to read it", "Why this work", "more") are in English. Only the captions can be changed.
