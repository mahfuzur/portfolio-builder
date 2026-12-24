# Typewriter Journal

A journal kept on a manual typewriter, its sheets lying one below another on a dark desk. Each entry is typed out key by key as it comes into view, and stays. Where the person has given an earlier wording for a phrase, it is typed first, hammered over with x's, and followed by the version they kept. Full brief: [017-typewriter-journal](../../briefs/017-typewriter-journal.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Name heading, with a line or two under it | `basics.name`, `basics.label`, `basics.location` | the name never; the rest when empty |
| The undated entry it opens with, mid-thought | `basics.summary`, `extras.why` | both are empty |
| The list of dates, each a link | every entry below | there is only one |
| An entry per job, school and project, oldest first | `work`, `education`, `projects` | there are none |
| "without looking it up", in two columns on tab stops | `skills`, with `extras.how` under it | both are empty (without skills, `how` is an entry of its own) |
| One more undated entry | `extras.outside` (or `interests`), `extras.sideProject`, `extras.next` | all are empty |
| "Write to me", then initials | `basics.email`, `basics.url`, `basics.profiles` | all are empty (the initials then close the last entry) |

- **Dates.** An entry is dated when it began. The date it ended is pencilled in the margin, as are a project's keywords. An item without a date is headed with a row of hyphens and keeps its place in the résumé's order.
- **"now"** is circled in the list beside the newest job that has no end date. When every job has ended, the newest dated entry says "latest" instead.
- **Red ribbon.** The last sentence of each entry: for a project or a job, that is its last highlight.
- **Faded ink.** School days before the first job or, in a longer journal without any, the oldest entry.
- **Sheets.** Entries share a sheet while they fit, about 220 words. A longer entry goes on over the next sheet under "-2-".

The pencil, the spare ribbon and the eraser on the desk are the same for everyone. `basics.image` is not used: the journal holds no photo.

## Reading in a hurry

A click, a tap or any key finishes the entry being typed. Scrolling on does the same. With more than fifteen entries only the first three seen are typed. With reduced motion, without scripts and in print, everything is already on the page. Screen readers get each entry whole from the start, with struck phrases marked as deletions.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `earlier` | a list of `{ "was": "...", "now": "..." }` | The changes of mind. `now` is a phrase exactly as it stands in your résumé; `was` is what you first wrote. A pair whose `now` is not found does nothing, so the ones supplied for the sample résumé vanish with it. Use `[]` for none. |
| `typing` | `"entries"`, `"first"`, `"off"` | Type every entry, only the opening one, or none. |
| `pace` | a number from 4 to 60 | Keys a second. |
| `notes` | `true` or `false` | The pencilled notes. |
| `sections` | any of `about`, `work`, `projects`, `education`, `skills`, `else`, `contact` | Which parts are in the journal. The order of the page does not follow this list. |
| `colors.paper`, `colors.ink`, `colors.faded`, `colors.ribbon`, `colors.stains`, `colors.desk` | a hex colour, `#rgb` or `#rrggbb` | The sheet, the three inks, the foxing, the desk. |

## Fonts

Courier Prime, Cutive Mono and Reenie Beanie, with Noto Sans Mono, Noto Sans Arabic, Noto Sans Hebrew, Noto Sans Devanagari and Noto Sans Bengali for the scripts those three lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- A résumé has no field for an earlier wording, so it is a setting of the design.
- "Started at", "On the side", "Next" and "How I work" are the only words the journal adds inside an entry. A right-to-left journal goes without them.
- A project dated only by its year is placed after the jobs begun that year.
- Scripts whose letters join or stack are typed a word at a time.

## Not done yet

- Chinese, Japanese and Korean use the sans-serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- Headings, month names and the pencilled "until" and "still here" are in English whatever the résumé's language.
- The brief asks for jobs "written as what was learned there". The journal uses the résumé's own summary and highlights as they stand, and does not reword them.
