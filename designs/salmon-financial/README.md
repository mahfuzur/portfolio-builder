# Salmon Financial

The markets pages of a financial daily, black on salmon stock, with a career printed as listings. Every job is a line in a ruled table: role, organisation, sector, from, to, years held, and a thin bar on a shared year axis. The visitor narrows the table and the counter in its last line rolls to the new figures. Full brief: [012-salmon-financial](../../briefs/012-salmon-financial.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Nameplate | `basics.name` | never |
| The lines beside it | `basics.label`, `basics.location`, and the date the figures are counted to | a line with nothing to say is left out |
| Enquiries, under the nameplate and at the foot | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Standfirst | the first sentence of `basics.summary`, or `basics.label`, or the newest job | none of these is there |
| Analysis | the rest of `basics.summary`, `extras.why`, `extras.how`, `extras.next`, and a paragraph that puts the tables' own figures into words | there is nothing to say |
| Posts held | `work` | there are no jobs |
| New issues | `projects`: name, kind (`keywords`), years, and the first highlight or the description as the result | there are no projects |
| Indices | `skills`: each family, its skills, and how many posts and projects name it | there are no skills |
| Appointments and qualifications | `education` | there are no schools |
| Unlisted, After hours | `extras.sideProject`, and `extras.outside` or `interests` | empty |

A column nobody has data for is dropped. `basics.image` is not used: this paper prints no portraits.

## What a visitor does

- **Filters** a table by sector, kind (open or closed) and period. Lines that fail go grey and close up; the counter follows. "How long did they work in drawing?" is answered by pressing Drawing.
- **Picks a section**, or **finds** a word in any line of any table.
- **Sorts** by any heading: once, the other way, then back to the order supplied.
- **Opens a line** for the full account, the remarks, and the figures worked out for it.
- **Presses a count** in the Indices to see the lines behind it.

The last line of the two larger tables stays at the foot of the window while its table is on screen, so the count is always in sight.

## How the figures are made

- Time is counted in whole months. Time that overlaps is counted once in a total.
- When a date is only a year, whole years are counted and no decimal is printed.
- A post with no end date runs to the visitor's own date. The built page cannot know that date, so before the script runs (or without scripts) it is counted to the latest date in the résumé and printed as "at least".
- "New issues in the same years" goes by date alone. It does not claim that a project belongs to a post.
- **Sectors.** A résumé has no sector field. A line's tags are the project keywords and skill families that its own words name, forgiving a plural or a short ending ("designer" names Design). When that reads badly, name them yourself with the `sectors` setting.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `analysis`, `work`, `projects`, `skills`, `education`, `sideProject`, `outside` | Which parts are printed. Remove one to leave it out. The order of the page does not follow this list. |
| `sectors` | an object: `{ "Employer as written in work[].name": ["Sector", "Another"] }` | Names the sectors of a post, in place of those found in its text. |
| `colors.stock`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The sheet and the type. |
| `colors.claret` | a hex colour | Emphasis, links and pressed chips. |
| `colors.tint` | a hex colour | Heading bands and alternate lines. |
| `colors.rule` | a hex colour | Hairlines. |
| `colors.bar` | a hex colour | Range bars. |

## Three widths

- **Desktop**: seven columns; standfirst beside the analysis; new issues beside the indices.
- **Tablet**: the standfirst runs across with the analysis under it. Six columns: the sector moves into the opened line.
- **Phone**: each post is two lines, role and years over organisation and range bar. The rest is in the opened line.

More than twenty lines are broken up by decade. A résumé with one post gets a third column of analysis when there is text for it, or larger type when there is not. A right-to-left name or label mirrors the page; figures and dates stay left to right.

## Fonts

Source Serif 4, Barlow Condensed and Spline Sans Mono, with Noto Serif, Noto Sans (at its condensed width) and their Arabic, Hebrew, Bengali and Devanagari relatives for the scripts those three lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The sector column depends on word matching, or on the `sectors` setting, because the résumé format has no field for it.
- Chinese, Japanese and Korean use the faces on the visitor's own device, because their web fonts would add hundreds of files to every build.
- Without scripts every line is printed open and in full, but the filters are hidden and the headings do not sort.
- The paper's own words (headings, the figures paragraph, month names) are in English only.
