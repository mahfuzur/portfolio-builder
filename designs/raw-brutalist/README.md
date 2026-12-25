# Raw Brutalist

A page nobody has dressed: the browser's own serif, blue links, one table with visible borders. Every job, project, skill group, course and contact is a numbered row, and a row opens in place. Full brief: [049-raw-brutalist](../../briefs/049-raw-brutalist.md).

## What it shows

| On the page | Comes from | Not shown when |
| :--- | :--- | :--- |
| The heading, and one sentence under it | `basics.name`; the first sentence of `basics.summary`, or `basics.label` when there is no summary | the sentence: both are empty |
| Row 1, `about` | title `basics.label`, Where `basics.location`; opens to the rest of the summary and `extras.why` | all are empty |
| More `about` rows: How I work, Outside work, What comes next | `extras.how`; `extras.outside` and `interests`; `extras.next` | that part is empty |
| `job` | `work` | there are no jobs |
| `project` | `projects`, then `extras.sideProject` | there are none |
| `skills`, one row to a group | `skills` | there are none |
| `study` | `education` | there is none |
| `contact`: the title is the link | `basics.email`, `basics.url`, `basics.profiles` | there are none |
| The last line | the size of the page's text in bytes, and once it has loaded, of the page with its markup, styles and scripts | |

A Where or When column with nothing in it is left out. `basics.image` is not used.

A blue title opens or leads somewhere. A black one has nothing more to say: a job with only a role, an employer and years is already complete in its row, so it does not open.

## Opening rows

Click anywhere in a row, or press <kbd>Enter</kbd> or <kbd>Space</kbd> on its title. The left border goes from 1px to 8px and the detail is there. A title turns purple once its row has been opened.

The address names the open rows: `#3,7`, `#all` or `#none`. Sending it to someone shows them the same rows. The numbers are the row numbers, so a link sent earlier can point to other rows after the résumé changes. Printing prints what is open.

## Links between rows

These are made only from words that are in the résumé:

- **Keywords** of a project that are also a skill, or part of the name of one, are links in brackets.
- **Also under skills** lists the skills, or skill groups, whose name appears in the text of a job or project.
- **See also** joins two jobs or projects when the text of one names the other. A name used twice is not linked.
- **Named in**, in a skills row, leads back. The row numbers are also in its Where column.

Following one opens its row, marks it yellow and goes there; Back returns.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `open` | `"about"`, `"job"`, `"project"`, `"skills"`, `"study"`, `"all"` or `"none"` | What is open when the address names nothing: the first row of that kind that can be opened. |
| `sections` | any of `about`, `job`, `project`, `skills`, `study`, `contact` | Which kinds of row there are. Their order is fixed. |
| `colors.link`, `colors.visited` | a hex colour, `#rgb` or `#rrggbb` | Links, and links already followed. |
| `colors.mark`, `colors.header` | a hex colour | The marked row, and the column headings. Keep both light. |

There is no font setting: no font is loaded, on purpose. Text is in the visitor's default serif and dates in their default monospace, so the page looks a little different on every computer. This is what the brief asks for instead of the catalogue's usual web font.

## Widths

- **Desktop (1280px):** rows as low as their text. The table stops at 900px and stays at the left.
- **Tablet (820px):** all five columns, every row and link at least 44px high.
- **Phone (390px):** Where moves under the title, and details use the full width of the table.

For right-to-left scripts the page and its table are mirrored.

## Without scripts

Titles are native disclosure elements and still open the row beneath them. The bracketed links and "open all" also work; "close all" only undoes "open all". The address does not follow what is opened.

## Not done yet

- The page's own words (column headings, kinds, "open all", "How I work") are in English whatever the résumé's language.
- The purple of a title is remembered until the page is reloaded, not between visits.
- `work` has no place in the résumé format, so a job's Where is its employer only.
