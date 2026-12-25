# Blueprint

An architect's drawing sheet in white line on blue. The person's working life is drawn as a building: a plan, a section and numbered details that refer to each other. Zoom in and the notes become readable. Full brief: [034-blueprint](../../briefs/034-blueprint.md).

## What it shows

| On the sheet | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Name, and one sentence under it | `basics.name`; the first sentence of `basics.summary`, or `basics.label` when that sentence is over 170 characters | the sentence: both are empty |
| General notes | the rest of `basics.summary`, then `extras.why`, `how` and `outside`. A note holds 80 words; a longer text goes on in the next note | all are empty |
| Plan: one room to a job, oldest by the entrance | `work` | there are no jobs |
| Trees beside the entrance | `interests`, up to six (more become a note) | there are none |
| Outbuilding | `extras.sideProject` | there is none |
| Proposed extension, in dashes | `extras.next` | it is empty |
| Section A–A: the building's footings | `education` | it is empty |
| Schedule of skills, ticked against rooms | `skills` | it is empty |
| Details, numbered | `projects`, then `extras.sideProject` | there are none |
| Key: what the marker, the room number and the dashes mean | the sheet itself | no corner is free for it, or there is nothing to explain |
| Title block | name, label, city, the years covered, and links from `basics.email`, `basics.url` and `basics.profiles` | the links: there are none |

`basics.image` is not used. Interest `keywords` are not shown.

## What is worked out, and how

- **Room sizes.** The two wings are as deep as their share of the years, so a room's floor area stands for how long the job lasted. When a very short job would leave no room for its lettering, or one wing would be too shallow, the sizes are evened out; the line "Floor area = time spent" is printed only when the areas are exact. A job of less than a year is an alcove, open to the corridor. A job without dates gets an average room and no dimension. A current job is measured to today, by the visitor's clock.
- **More than twenty jobs.** The oldest are listed in one hatched block marked "Existing".
- **Which room a project's marker is in.** The job whose text names the project (or that the project names), else the job its dates overlap most. A project with neither is marked in the corridor.
- **Named in rooms.** A room is ticked for a skill only when the job's own words, or those of its projects, contain the skill's name or one of its keywords.
- **The drawings in the details** are eight ordinary pieces of building (an arch, a stair, a timber joint, a window, a footing, a spiral stair, an eaves, a truss) used in turn. They say nothing about the project; the notes do.

## Reading the sheet

| | |
| :--- | :--- |
| Mouse | The wheel zooms to the pointer, dragging moves the sheet, a click goes to what was clicked. |
| Touch | Pinch, drag, tap to step nearer. A double tap goes straight to what can be read there, and from there back to the whole sheet. |
| Keyboard | <kbd>Tab</kbd> goes through rooms, markers and links, and the view follows. <kbd>+</kbd> <kbd>-</kbd> zoom, arrows move, <kbd>0</kbd> or <kbd>Esc</kbd> shows the whole sheet. |

A yellow marker has a detail number over the zone of the sheet it is drawn in. Following it pulls the view back, crosses the sheet and closes in. The white marker beside a detail's name leads back to its room. "Sheets" lists every drawing.

Lettering too small to read is drawn as plain ruled lines. A drawing is a pale outline until it is first looked at, and then inks itself in: centre lines, walls, dimensions, lettering. With reduced motion everything is already inked and the view cuts from place to place.

The sheet and the outline a screen reader reads are the same elements. With scripts off, in print, or if the sheet cannot be laid out, they run down the page as a plain headed outline.

## Widths

`sheet.js` measures all the lettering, tries several sheet widths and keeps the one that can be shown largest.

- **Desktop (1280px):** a landscape sheet. Notes and schedule stand left of the plan and section, details run along the foot, the title block is in the lower right corner.
- **Tablet (820px):** an upright sheet. Plan and section take the full width, then notes beside the schedule, then details in columns.
- **Phone (390px):** a long sheet fitted to the width. The corridor runs down the page with rooms on both sides, and a detail's notes hang below its drawing. Going to a room, note or detail brings its lettering to 16px where the sheet has it at full size.

For right-to-left scripts the sheet is mirrored: the plan reads from the right and the title block is in the lower left corner.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `notes`, `plan`, `details`, `section`, `schedule`, `queries` | Which drawings are on the sheet. The title block always stays; `queries` is its links. The order is fixed. Without the plan, `extras.next` and `interests` become notes. |
| `folds` | `true` or `false` | The two creases. |
| `colors.sheet`, `colors.border` | a hex colour, `#rgb` or `#rrggbb` | The paper, and the table and controls around it. Keep both dark. |
| `colors.line` | a hex colour | Lines and lettering. |
| `colors.grid`, `colors.fold` | a hex colour | The faint grid and the creases. |
| `colors.highlight` | a hex colour | Markers and the focus mark. |

## Fonts

Stardos Stencil, Architects Daughter and Azeret Mono, with Noto Sans, Noto Sans Arabic, Hebrew, Devanagari and Bengali for the scripts those lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The sheet is not a fixed 4000 by 2800 units. It takes the size its contents and the screen ask for, and is upright on a tablet and a phone.
- The sheet's own words ("Plan", "General notes", "Queries to", "yr", "mo") are in English whatever the résumé's language.
- Chinese, Japanese and Korean use the face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- On a phone, "Whole sheet" fits the sheet's width, as the brief asks, so a long sheet runs on below the screen.
- Between the whole sheet and a close view, two markers in one room can stand closer than 44 pixels apart on a touch screen, so their touch areas overlap. Zoomed in to read, every marker and link has 44 pixels or close to it.
- A room crowded with text is lettered smaller. The view stops at three times full size, so such a room may need a pinch to read on a phone.
