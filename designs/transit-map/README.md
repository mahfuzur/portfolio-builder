# Transit Map

The folded diagram of an underground railway, redrawn for one life. Coloured lines run level, upright or at forty-five degrees across cream paper; each line is a strand of a career and each stop on it a job, a project or a course. Full brief: [200-transit-map](../../briefs/200-transit-map.md).

The page opens on the "you are here" stop, where all lines meet. The first line draws itself from its oldest stop to that point, and a frame closes around it. The other lines wait in a pale tint until the visitor travels them.

## What a visitor does

- **Chooses a stop.** Its line is inked from where the pen last stood to that stop, the names along it darken as the pen passes, and a card opens beside it. The strip at the head of the card lies on the line itself and has buttons for the stop before and the stop after.
- **Changes line.** A white ring means that two lines share a stop. The card of such a stop tells both sides and says why they meet there. "Change to" moves the visitor onto the other line, and that one is inked instead. This is how one part of a career leads to another.
- **Follows a skill.** Small symbols beside the names stand for groups of skills. A symbol picked in the key frames every stop that names the skill.
- **Looks from further away.** "Whole map" shows the complete sheet; a press anywhere goes down to that place. "Line view" straightens one line out into a list of its stops. "As a list" shows everything as plain text.

The sheet is moved by dragging, scrolling or touch. It is an ordinary scrolling area, so it never holds on to the page around it.

| Keys, with a stop in focus | |
| :--- | :--- |
| Left, Right | the stop before or after, on the same line (swapped on a mirrored map) |
| Up, Down | change line, at a ring |
| Enter | open the card and read it |
| Esc | close the card, the key or the line view |

## What it shows

| On the map | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Title block | `basics.name`, `basics.label`, the first sentence of `basics.summary` (or of `extras.why`) | each line on its own |
| Red line, Work | `work` | there are no jobs |
| Blue line, Study | `education` | there is none |
| Green line, Projects | `projects` | there are none |
| Yellow line, Own time | `extras.outside` with `interests`, as "Away from work"; `extras.sideProject` | all are empty |
| "You are here" | `label`, `location`, `summary`, `extras.why`, `extras.how`, all `skills`, and the lines that meet there | never |
| Contact, where all lines end | `basics.email`, `url`, `profiles` | all are empty |
| "What comes next", at the end of a dashed way | `extras.next` | it is empty; the dashed way stays, with no name |
| Symbols, eight at most | `skills`, one for each group | no entry names the group |

The colours go to the lines in that order, so without education the projects are blue. `basics.image` is not used. The full title of a stop is on its card; on the map a name has two lines at most.

A diagram is not a calendar: stops are evenly spaced whatever the years between them, and how far up, down or along a stop stands means nothing.

## The rules

**Which entry goes on which line.** The part of the résumé it is written in decides: jobs on Work, education on Study, projects on Projects, side project and life outside work on Own time. The design does not guess at themes such as "teaching", because a résumé does not say. `lines` is there for that.

**The order of stops.** Oldest first. When every entry of a list has a start date, the dates decide; otherwise the list is turned round. A project follows the job it came from.

**Where two lines meet.** There is a ring only where the résumé gives a reason, and the card states the reason:

1. **A project and a job:** the text of one names the other, or the project's dates fall inside exactly one job.
2. **A course and a job:** their dates overlap, as far as the dates tell. A course that ended in 2013 and a job that began in August 2013 share the year 2013, and the card says just that. The line meets the first such job.
3. **The side project and a job:** the text of one names the other.
4. **The owner says so**, with `meets` or by putting one entry on two lines.

A project without a ring is on its line all the same, only not tied to a job. Lines that pass without a ring have nothing to do with each other there; the lower one is broken for the width of the other, and the key says so.

**Which stop has which symbol.** A stop gets the symbol of a skill group when its entry names the group or one of its keywords, as whole words ("Waterfronts" counts for "waterfront", "designer" does not count for "design"). A project keyword may also be half of a double name: "Drainage" counts for "Grading and drainage". Groups named nowhere have no symbol; they are listed in the key and on the "you are here" card.

## Settings

Edit `design.json` in this folder. A value that is not valid, and a name that matches nothing, is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `lines` | `[{ "name": "...", "stops": [...], "color": "#..." }]` | Your own strands, up to five. Entries you do not mention stay on their usual line. `color` is optional. |
| `meets` | `{ "Entry": "Entry" }` | The job (or course) an entry is tied to, instead of what the rules find. `""` for none. |
| `uses` | `{ "Skill group": ["Entry", ...] }` | The stops with the symbol of that group, instead of those found in the text. `[]` for none. |
| `sections` | any of `work`, `projects`, `study`, `own`, `skills`, `contact`, `next` | Which parts are on the map. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `rtl` mirrors the sheet. `auto` does so when the name is in a right-to-left script. |
| `opening` | `true`, `false` | Whether the first line draws itself when the page opens. |
| `colors.paper`, `colors.ink` | a hex colour | The sheet; lettering, rings and frames. Keep them far apart. |
| `colors.lines` | up to four hex colours | The lines, in order. The lettering on a colour turns dark or light by itself. |

In `stops`, an entry is written by its name: the employer, the project, the school. The words `"work"`, `"study"`, `"projects"` and `"own time"` mean all entries of that kind, which is also how a line gets another name. An entry on two lines becomes a ring. For the sample résumé, three strands could be:

```json
"lines": [
  { "name": "Public parks", "stops": ["Fernbank Studio", "Tidewater Parks Trust", "Saltmarsh Boardwalk"] },
  { "name": "Schools", "stops": ["Tidewater Parks Trust", "Schoolyard Rain Gardens", "study"] },
  { "name": "Industrial land", "stops": ["Greyfield & Moss", "Kiln Yard Pocket Park"] }
],
"meets": { "The Puddle Atlas": "Tidewater Parks Trust" }
```

Two entries with one name: write `"Employer, position"` for one post among several, or `"Orchard Lane#2"` for the second of that name in the résumé file. The plain name means all of them.

The line with the most jobs is the main one, and the others run beside it. A fifth line is dashed in ink, since there are four line colours. More than five are not drawn: what is left over rides on the fifth.

## From one job to thirty

- **One job and nothing else** makes a short line: the job, "you are here", and the dashed way onward. With an email address or another link there is also the Contact stop.
- **No jobs:** the first line there is takes the main place. A name alone is the "you are here" stop and the dashed way.
- **Up to nine stops across** have level names on a desktop. With more they are set closer, in the condensed face, on a slant.
- **After twelve stops** the lines turn in a long bend and run back, so thirty jobs make three rows, or three columns on a phone or tablet. "Whole map" then shows the shape of the career, and the names are read close up.
- **Names never lie on a line, a mark or another name.** Each is tried in up to 18 places around its stop. If none is free the stops are moved apart and the sheet is drawn up again, nine times at most. A name that still finds no room is left off the sheet, but its tick, card and list entry stay. In a check of 2,100 sheets made from invented résumés this happened to one name, on a sheet with five lines. The tab with a line's name is left off more readily, on a few sheets in a hundred, since the key has it.

## Widths

The sheet is drawn up afresh for each, never scaled.

- **Desktop (1280px):** the lines run level. Title block and key lie in the corners, and the card stands on the sheet beside its stop.
- **Tablet (820px):** the lines run upright in wide lanes, with names level beside them. The title is a band across the top with the sentence on its right, the key lies open in the lower corner until a card opens, and the card is a sheet at the foot.
- **Phone (390px):** upright in narrower lanes, about two screens wide. Cards and the key rise from below, the line view fills the screen, and four buttons stand along the lower edge. Every stop answers to an area of at least 44px.

A phone held sideways gets the desktop sheet with the key closed.

## Without motion, without scripts

With reduced motion every line is fully inked from the start and the view jumps. The drawing is hidden from screen readers; each stop is a button with its name, dates and lines, and the plain list of every line and stop is always in the page as well. With scripts off, and on paper, that list is the page.

## Not a real network

The map belongs to no operator and follows none: no real line or station names, no zones, no emblem in the title block, and none of the lettering such networks are known by. Its marks are its own: square ticks, rings with a small square for each line inside, line names on tabs with two corners cut, and an eight-sided frame for "you are here".

## Fonts

Barlow and Barlow Condensed (SIL Open Font License), loaded at build time and served from your own site. Scripts these two lack, such as Arabic, Hebrew, Greek, Cyrillic and Chinese, use the visitor's own system font.

## Not done yet

- The brief makes a map of three stops from one job. With no contact details in the résumé there is nothing to put at the third, so it has two and the dashed way.
- The brief has three lines when none are named. Own time is a fourth, and appears only when the résumé has something for it.
- Once a line is inked it stays inked, so travelling back over it opens the card without drawing the line again.
- The design's own words ("Key", "Change to", "You are here") are in English only.
