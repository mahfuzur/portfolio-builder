# Storyboard

A cork wall with white storyboard sheets pinned to it. Every job and project is told shot by shot in numbered pencil frames with a note under each, and dragging the strip under a sheet plays its frames as a rough animatic. Full brief: [121-storyboard](../../briefs/121-storyboard.md).

## What a visitor does

- **Drags the strip under a sheet.** The board gives way to one large frame that shows the shot under the hand, with its note as a subtitle. The figure really walks, the bricks go up, the camera pushes in, one hard drawing after another. Let go and the board comes back with that shot ringed in red.
- **Presses the play mark** beside a strip to have the sheet play through by itself, with time to read each note.
- **Drags or plays the bar at the foot of the wall**, which runs through every sheet in order in a large frame over the wall. Letting go leaves the wall at that sheet.
- **Presses a frame** to enlarge it.
- **Presses a header in the stack** of earlier work to bring that sheet forward.

| Key | Does |
| :--- | :--- |
| Tab | Reaches the strip of each sheet, which says "shot 2 of 3" |
| Left, Right, Home, End | Step through the shots |
| Enter | Enlarges the shot |
| Space | Plays the sheet, or stops it |
| Escape | Back to the board |
| Page Up, Page Down | On the bar at the foot: a sheet back or on |

## What it shows

| On the wall | Comes from | Left out when |
| :--- | :--- | :--- |
| Title sheet | `basics.name` lettered in the middle frame; the first sentence of `basics.summary` under it (else `label`, else the newest job). Then up to three shots: who (`label` and the next sentence), where (`location`), why (`extras.why`) | never; each shot when it is empty |
| Typed breakdown | `skills`, a department for each group, and `interests` as the last one | both are empty |
| A sheet for each job | `work`: a frame for each point of `summary` and `highlights`. With neither, one frame with the employer as its note | there are no jobs |
| Sheets tagged "Insert" | `projects`: `description` and `highlights`, then keywords and link. Pinned over the corner of their job's sheet, or by themselves when they belong to none | there are no projects |
| "Side project" | `extras.sideProject` | it has no name |
| About me | the rest of `summary` and `why`, then `extras.how`, `outside`, `next` | nothing is left to say |
| Flashback | `education`: a frame for each school, or two for a single one | there are none |
| Contact, reading "End" | `basics.email`, `url`, `profiles` | there are no links |

- **Notes** hold twenty words. A longer text is cut where a sentence or a clause ends and goes on in the next frame. Nothing is reworded.
- **Frames.** Two, four or six go two abreast. An odd number starts with one wide frame, so no box is ever blank. More than six points go on to a second sheet below.
- **Which job a project hangs on:** the job whose own text names it; if none does, the one whose dates it shares most. Correct it with the `from` setting.
- **More than ten jobs:** the newest nine have sheets, the rest lie in a stack showing their headers.
- **A long name** of three words or more is lettered across three frames. On a phone those would be too small to read, so one frame holds all of it.
- `basics.image` is not used.

### The drawings

There are 40 staged vignettes in `shots.js`, such as a door, a table, a road, a crowd, a wall being built. Each is a small scene with real perspective, drawn by a pencil made in `pen.js`: blue construction, uneven dark lines gone over twice, and shading with the side of the lead. A note gets the vignette its own words fit best. When none fits it gets a neutral one (a door, a road, a window). They illustrate the words and claim nothing about the person. All people in them are pegs without faces; the one in the shaded coat is the person the board is about.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sheets hang on the wall. The order is fixed. The title sheet is always there; without `about` it has no "why" and there is no About sheet. |
| `from` | `{ "Project name": "Employer name" }` | Pins a project to that job. |
| `drawings` | `{ "Project or employer name": ["jetty", "crowd"] }` | Your own choice of vignettes for a sheet, frame by frame. The names are the keys of `SHOTS` in `shots.js`. The titles `"about"` and `"education"` work too, and `"why": "rain"` sets the frame on the title sheet. |
| `boil` | `true` or `false` | Whether lines waver between two tracings while a frame is enlarged. |
| `colors.cork`, `sheet`, `pencil`, `construction`, `marker`, `pin` | a hex colour, `#rgb` or `#rrggbb` | The wall, the paper, the lead, the blue underdrawing, the red marker and tags, the pins. |

Fonts: Cabin Sketch, Schoolbell and Libre Franklin (SIL Open Font License; Schoolbell is under the Apache License 2.0), loaded at build time and served from your own site. Schoolbell and Cabin Sketch have Latin letters only, so other scripts appear in the reader's system face in pencil grey. The cork is a picture made in code.

## Widths

- **Desktop (1280px):** three sheets across. The title sheet takes two of them with the breakdown pinned beside it.
- **Tablet (820px, upright):** two across, the title sheet over both. Strips and buttons are 44px high.
- **Phone (390px):** one across. Frames stay two abreast, and only the note of the current frame is shown, under the frames; that frame has a dark number.

Right-to-left résumés hang from the right, and their frames, strips and bar run from the right.

With reduced motion nothing plays or wavers: the play marks go away, the bar at the foot steps one shot at a time, and dragging shows one still a shot. Without scripts the board stands still with every note visible.

## Not done yet

- Printed words (Sheet, Skills, Flashback, About me, Contact and the tags) are English.
- Vignettes are matched by English words. Notes in other languages get the neutral ones unless `drawings` says otherwise.
