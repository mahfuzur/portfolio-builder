# Paper Sheets

Cut paper in flat colour, lying in a loose pile on a pale grey table. Each sheet is a part of the person. Touch one and it grows from under your finger until its corners reach the corners of the screen; put it back and it goes to the bottom of the pile. Full brief: [062-paper-sheets](../../briefs/062-paper-sheets.md).

## What it shows

| Sheet | Comes from | Not there when |
| :--- | :--- | :--- |
| White, on top | `basics.name` and the first sentence of `basics.summary` (or `basics.label`) | always there |
| White, opened ("About") | `basics.summary`; up to three facts from `basics.label` and `basics.location`, the newest job without an end date, and `interests`; then `extras.why`, `how`, `outside` and `next` as four smaller sheets | there is only a name: the white sheet then does not open |
| Indigo ("Experience") | `work`, each job a two-line piece of paper. After twelve, the older ones fold under "Earlier" and their years | there are no jobs |
| Teal ("Projects") | `projects`, then `extras.sideProject` as the last card. Nine cards, then "Show all" | there are neither |
| Amber ("Skills") | `skills` as rounded chips under their group. Skills without keywords share one row of chips | there are no skills |
| White with an indigo label ("Education") | `education` | there is none |
| Coral tab ("Get in touch") | `basics.email`, `basics.url`, `basics.profiles` | there are no links |

A job or project opens one level further when it has more to say than its card already shows (a summary, highlights, keywords or a link). Without that it is a plain piece of paper, not a button. `basics.image` is not used.

A strip carries a short note at its far end: the years covered or how many there are, worked out from the résumé.

## Using it

| | |
| :--- | :--- |
| Mouse, touch | Tap a strip, the top sheet or the coral tab to open it. The arrow puts it back. |
| Keyboard | Tab through the sheets from the top of the pile down, Enter to open, Escape to put back. Focus stays inside an open sheet and returns to its strip. |

A sheet that has been read goes to the bottom, so the next unread one is on top and shows its face: the newest job, the first projects, the skill groups. When all have been read in order, the pile is back as it started.

With reduced motion there is no deal, and a sheet fades in at full size. Before the scripts run, or if they never do, the strips are links to the same sheets lying open in order further down the page. The printed page is those open sheets.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `deal` | `true` or `false` | Whether the sheets are dealt onto the table when the page opens. |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `contact` | Which sheets there are, and their order below the white one. |
| `labels.<sheet>` | a short text; also `labels.about` | The name printed on that strip. |
| `colors.table`, `colors.experience`, `colors.projects`, `colors.skills`, `colors.contact` | a hex colour, `#rgb` or `#rrggbb` | The table and the sheets. Type turns white or dark, whichever can be read. The Education label takes the Experience colour. |

## Widths

- **Desktop (1280px):** a 720px pile with 56px strips, each sheet turned about a degree, the tab poking out to the side.
- **Tablet (820px):** a taller, upright pile with 68px strips. The tab stands on end in the margin. Opened sheets use larger type and larger pieces of paper.
- **Phone (390px):** sheets run the full width and lie level, strips are 64px, and the tab is a 56px strip along the bottom edge.

In a low window the pile gets lower, so every strip stays in sight. Names in right-to-left scripts mirror the pile, the deal and the opened sheets, and move the tab to the left.

## Fonts

Lexend and Source Sans 3, with Readex Pro (Arabic), Manrope (Cyrillic and Greek), Rubik (Hebrew) and Poppins (Devanagari) for the scripts Lexend lacks. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Where it departs from the brief

- The brief makes opened views white. Here a sheet keeps its colour when it opens, because it is the same piece of paper; the jobs and projects on it are white and open white.
- Sheets are turned by half a degree to one degree. With a full two degrees the edges cut into the labels on 56px strips.

## Not done yet

- The printed words ("Why I do this", "Now", "Earlier", "Show all") are in English. Only the sheet names can be changed.
- Chinese, Japanese, Korean and scripts not listed above use the visitor's own font.
