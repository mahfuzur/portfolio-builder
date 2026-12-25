# Dense Spec Sheet

A component data sheet in which the component is a person. White paper, small tight type, numbered sections, ruled tables, footnote marks and a revision line. The visitor ticks a filter and every table on the sheet cuts itself to the rows that match, in one frame. Full brief: [064-dense-spec-sheet](../../briefs/064-dense-spec-sheet.md).

## What a visitor does

- **Reads the head.** The name where a part name would go, then one sentence in ordinary prose, then the tables.
- **Ticks a filter.** Kinds of entry, a range of years, tags. Each option shows how many rows it would leave. The sentence above the sheet says what is shown, such as "Showing 3 of 18 rows: Waterfronts", and the term turns yellow wherever a row names it. Section numbers and row numbers never change.
- **Sends the question on.** The filter lives in the address (`?tag=waterfronts&from=2018`). "Copy link" copies it.
- **Follows a reference.** "Cited in rows 2.1, 3.1" jumps to those rows and shades them.
- **Sees where they are.** The contents list sets the sections now on screen in bold and counts the rows left in each.
- **Prints it.** "Print" gives a clean sheet of what is shown, without the sidebar. The sample fills two A4 pages.

Two ticks in one group mean either one; ticks in different groups must all hold. Nothing on the page moves, fades or slides.

## What it shows

| Section | Comes from | Left out when |
| :--- | :--- | :--- |
| Head | `basics.name`, `basics.label`, the first sentence of `basics.summary` (without one, the current post) | never |
| Revision | the latest date anywhere in the résumé | there are no dates |
| Summary, Table 1 | `basics.label`, `basics.location`, jobs with no end, the years covered, the rest of `basics.summary`, `extras.why`, `extras.how`, `extras.next`, `extras.outside` (or `interests`) | all are empty |
| Figure 1 | the dates of `work`, one box for each calendar year | no job has a date |
| Experience | `work` | it is empty |
| Projects | `projects`, then `extras.sideProject` as the last row | both are empty |
| Capabilities | `skills`, one row for each keyword | it is empty |
| Education | `education` | it is empty |
| Contact | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Notes | texts too long for a cell, and how two of the entries are worked out | there are none |

A section with nothing in it is removed and the later ones renumber. A column that no row can fill is removed; otherwise an empty cell shows a dash.

**Tags** are the skills and the keywords of the projects. A row cites a tag when its text contains those words next to each other; singular and plural count as the same, and "Grading and drainage" is cited by a row that names either. A capability's years are the years of the rows that cite it. The sheet never gives a rating. A tag that no job, project or school names is not offered as a filter, but the skill keeps its row.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `summary`, `experience`, `projects`, `capabilities`, `education`, `contact` | Which sections are on the sheet. Their order is fixed. |
| `filters` | any of `kind`, `years`, `tags` | Which groups of controls the sidebar has. An empty list leaves only the contents. |
| `figure` | `true` or `false` | Shows or hides Figure 1. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the sheet when most of the name, label and summary is in a right-to-left script. |
| `colors.paper`, `colors.ink`, `colors.rule`, `colors.shade`, `colors.link`, `colors.match` | hex colours | Page, text, hairlines, table heads, links and the mark behind a filtered term. |

Fonts, all under the SIL Open Font License: Barlow Semi Condensed and DM Mono, with Roboto Condensed for Cyrillic and Greek, and narrow cuts of Noto Sans Arabic and Noto Sans Hebrew.

## Widths

- **Desktop (1280px):** a 240px sidebar with the filters above the contents. Figure 1 stands under the Experience table. The table heads stay in view under the result sentence.
- **Tablet (820px):** the sidebar stays, with 44px rows. Each table row is set on two lines under a two-line head in Experience and Projects, so scope and results keep a readable width.
- **Phone (390px):** no sidebar. A "Filters" button in the result line opens a full-screen form. Each row is a block of labels and values under a shaded line with its number.

With scripts off, the whole sheet shows and the filters are hidden.

## Not done yet, or done differently

- The brief gives Experience a place and Projects a role. A résumé has no field for either, so those columns are not there; Projects shows its subjects instead.
- An option that the current question empties is greyed and shows 0. The brief hides it, but then the list would shift under the pointer between two ticks. Options that could never leave a row are hidden.
- An option's number counts the rows it gives on its own within its group. With another tick already in that group, the sheet shows both together.
- On a phone, a capability leaves out the values it does not have instead of showing dashes.
- The sheet's own words (headings, labels, the result sentence) are in English only, also on a mirrored sheet.
- Chinese, Japanese and Korean use the visitor's own typeface at normal width.
