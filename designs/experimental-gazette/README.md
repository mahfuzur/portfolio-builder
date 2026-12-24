# Experimental Gazette

An independent paper on one sheet far too large for the screen. The visitor holds and drags it. Headlines run sideways, a field note is printed across the job it grew out of, and every report lies under a flat colour slab that wipes off when it nears the middle of the view. Full brief: [011-experimental-gazette](../../briefs/011-experimental-gazette.md).

## What it shows

| On the sheet | Comes from | Left out when |
| :--- | :--- | :--- |
| The first corner: the name, and one sentence in typewriter face | `basics.name`; `basics.label` and `basics.location`, or the newest job | the sentence only, when there is nothing to say |
| Editorial, with a boxed "Why it matters here" | `basics.summary`, `extras.why` | both are empty |
| Reports, one per job, with a boxed "Findings" list | `work` | there are no jobs |
| Field notes, one per project, ending in a boxed result | `projects` | there are no projects |
| Back issues | the oldest jobs (and projects) past 24 reports | everything fits |
| How the work is done, On the side, Off duty, Tomorrow | `extras.how`, `extras.sideProject`, `extras.outside` (or `interests`), `extras.next` | each when empty |
| Corrections and clarifications | `education` | there are no schools |
| The words round the edge of the sheet | `skills` | there are no skills |
| Imprint, in the last corner | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

`basics.image` is not used: this paper prints no photographs. The slabs, arrows and rules are the paper's own ornament. They fill the largest bare places and mean nothing.

## Getting about

- Drag with a mouse, swipe, or use a trackpad. The arrow keys, Page Up, Page Down, Home and End work too. Tab goes from piece to piece and centres each one.
- Pressing a covered or a pale piece brings it to the middle.
- The locator in the corner shows the whole sheet. Slabs on it turn grey as they come off. Press or drag on it to travel.
- "Contents" opens a large plan with a list of every piece. On a phone the locator is this 44px button.
- "Read in order" sets everything as one plain column, also at the address `#read`. Every piece has its own address, such as `#imprint`.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"sheet"` or `"read"` | Whether the page opens as the sheet or as the plain column. |
| `sections` | any of `about`, `work`, `projects`, `notes`, `education`, `skills`, `contact` | Which parts are printed. Remove one to leave it out. `notes` is the four small pieces from `extras`. The order of the sheet does not follow this list. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The sheet and the type. |
| `colors.signal`, `colors.cobalt`, `colors.highlighter` | a hex colour | The slabs. Text on cobalt and on the highlighter turns to paper or ink, whichever reads better. Keep cobalt dark, because field-note titles are set in it on the paper, and keep signal bright, because ink is printed over it. |
| `colors.fine` | a hex colour | The panel numbers. |

## Choices worth knowing

- **Which project crosses which job.** A résumé has no field for it. A project crosses a job when the job's text names it (or the other way round), or when its years fall inside the years of exactly one job. The note says which: "See ..." or "Same years as ...". Anything less certain stands clear. A job carries two projects at most.
- **The layout is computed, not random.** `impose.js` measures every piece, tries several sheet widths and keeps the best filled one. The same résumé in the same window always gives the same sheet.
- **Near the edges** a corner piece can never reach the middle, so there the point being looked at leans towards the edge. Every piece can be uncovered and brought forward.
- **Tablet.** The brief gives no tablet layout. Held upright, the sheet is about two and a half tablets wide, with narrower reports and the locator kept.
- The skill words run round the edge more than once when there are few of them, as a printed border does. Screen readers get one plain list.

## Fonts

Anton, Newsreader and Space Mono, with Noto Sans, Noto Sans Arabic, Hebrew, Devanagari and Bengali for the scripts those three lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- Chinese, Japanese and Korean use the heaviest sans on the visitor's own device (Noto Sans CJK or PingFang where present), because their web fonts would add hundreds of files to every build.
- A piece that has been pushed back to its pale tint is hard to read until the visitor moves towards it or presses it. The brief asks for this.
- The paper's own words ("Findings", "Back issues", "Tomorrow") are in English only.
- Field notes cross a crease where the layout happens to put one. They are not moved to make it so.
