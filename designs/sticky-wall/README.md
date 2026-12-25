# Sticky Wall

The wall of a meeting room an hour after a workshop: square paper notes in four colours, grouped under strips of masking tape, with one larger cream note in the middle that carries the name. Full brief: [030-sticky-wall](../../briefs/030-sticky-wall.md).

## What a visitor does

- **Looks around.** Drag the empty wall, scroll, or use the arrow keys. Groups that are out of view leave a small tape flag at the edge of the screen; press one to go there.
- **Moves notes.** Drag any note anywhere. On a touch screen, hold it for a moment first. Notes it would cover shuffle sideways to make room.
- **Reads behind a note.** A note with paper showing behind it has more to say. Tap it and the next sheet comes forward, larger.
- **Sorts the wall.** `by time` hangs everything dated along one long strip of tape. `by kind` puts each project beside its job. `by skill` gathers jobs and projects around the skill they used.
- **Builds a Keep row.** Drop a note on the strip marked Keep, or tap it and press "Keep this". The row can be reordered by dragging, survives a reload, opens at full size and prints as one sheet.

With a keyboard: Tab to a note, Space to pick it up, arrows to move it (Shift for longer steps), Space to put it down, K to put it on the Keep strip, Escape to cancel. Enter brings the next sheet forward. Moves are read out by screen readers.

## What it shows

| On the wall | Comes from | Left out when |
| :--- | :--- | :--- |
| Cream note | `basics.name`, the first sentence of `basics.summary`, `label`, `location`. The rest of the summary is behind it. | never; each line only when empty |
| Yellow notes around it | `extras.why`, `how`, `outside` (else `interests`, which otherwise go behind it), `next` | each when empty |
| Pink notes | `work`: position, employer, years. Summary, highlights and link behind. | there are no jobs |
| Blue notes | `projects`: name and one line, chosen from the project's own words. Everything else behind. | there are no projects |
| Blue note "On the side" | `extras.sideProject` | it has no name |
| Small green notes | `skills`: a tape strip for each group, a note for each keyword | there are no skills |
| Yellow notes with a year in the corner | `education` | there are no schools |
| Sheet with tear-off tabs | `basics.email`, `basics.url`, `basics.profiles`. More than six links get a second sheet. | there are no links |

`by time` appears only when at least two different years are known, `by skill` only when a job or project can be matched to a skill. With one sort left, the strip of sorts is not shown.

After twelve jobs, the older ones wait in a pad labelled "earlier" that fans out when pressed. `basics.image` is not used.

## Two things it works out by itself

- **Which job a project came from.** The job whose text names the project; if none does, the newest job whose years include the year the project started. Correct it with the `from` setting.
- **Which skill a job or project used.** The words of each skill are looked for in keywords, names and descriptions. A job without a match of its own goes where its projects go. What matches nothing hangs under "Everything else".

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sort` | `"kind"`, `"time"` or `"skill"` | How the wall hangs when it is opened. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which groups are on the wall. The cream note always is; `about` is the yellow notes around it. |
| `from` | a map from a project's name to an employer's name, such as `{ "Harbour Steps": "Studio 9" }` | Puts a project beside the right job. |
| `colors.wall`, `cream`, `yellow`, `pink`, `blue`, `green`, `tape`, `ink` | a hex colour | The wall, the papers, the tape and the marker. |

## Fonts

Permanent Marker on the tape, Gochi Hand on the notes, Karla for the few controls, and Noto Sans (with its Arabic, Hebrew and Bengali families) for the scripts those lack. All are open licensed, loaded at build time and served from your own site. Chinese, Japanese and Korean use the reader's own system font.

## Widths

- **Desktop (1280px):** a wall two to three screens wide. Jobs in rows of four, notes 190px.
- **Tablet (820px):** a taller wall, about two screens each way. Jobs in rows of three, notes 168px, picked up by holding.
- **Phone (390px):** two notes wide and moved up and down. Notes 150px with 16px writing, the sorts in a bar at the bottom and the Keep strip above it.

A name in a right-to-left script mirrors the wall. With reduced motion nothing tilts, bounces or travels. Without scripts the page is a set of headed lists with every sheet laid out.

## How it is made

`model.js` turns the résumé into notes and `writing.js` decides how much fits on a sheet in which of three sizes. `layout.js` hangs the notes for each sort and packs the groups around the cream note. `index.jsx` holds the camera, the hand and the keys, `Keep.jsx` the row, and `motion.js` every movement.

## Choices worth knowing

- The Keep strip is fixed to the bottom of the screen instead of hanging on the wall, so that it can be reached from anywhere.
- Only the Keep row is remembered. Notes moved on the wall go back when the page is reloaded or sorted.

## Not done yet

- The tape headings and buttons are in English whatever language the résumé is in.
- Tab order follows the résumé, not the current sort. The three sorts are read out when chosen, but the sorted groups are not headings of their own.
