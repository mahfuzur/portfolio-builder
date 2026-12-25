# Lab Notebook

A bound laboratory notebook, open at one page of squared paper on its dark cloth cover. Every page has a number, a ruled box for its subject and date, and a signature at the foot. Projects are written up as experiments, and the page numbers are real: a method named in the text says where to find it, and the table of methods points back. Full brief: [129-lab-notebook](../../briefs/129-lab-notebook.md).

## What a visitor does

- Turns to a part of the book by its paper flag, and scrolls through that part's pages.
- Follows a pencilled "see p. 7" to the table of methods, where that row is ringed in ink. The page numbers in the table lead back, and ring the place they came from. Rings stay until the page is reloaded.
- Sees which methods did real work: each row is tallied, one stroke for each entry that names it.
- Scrolls to a conclusion and watches the red pen close a box round it.

Every part, page, experiment and method has its own address (`#methods`, `#p-4`, `#experiment-2`), and Back returns to where the reader was.

## What it shows

| Flag | Comes from | Left out when |
| :--- | :--- | :--- |
| Owner, first page | `basics.name`, `label` (or the newest job) and `location`; the first sentence of `summary`, then the next 90 words or so | never |
| Owner, next pages | the rest of a long `summary`, `extras.why`, `extras.outside` (or `interests`), `extras.sideProject`, `extras.next` | all are empty |
| Experiments | `projects`, each on a page of its own; more than six and the flag opens on a contents list | there are no projects |
| Log | `work`, newest first, with the years in the margin and a chart of the dated jobs | there are no jobs |
| Methods | `extras.how`, then a row for each keyword in `skills` (or the skill itself when it has none) | both are empty |
| Training | `education`, a typed slip each, taped in | there is none |
| Contacts | `basics.email`, `url` and `profiles`, on the label inside the back cover | all are empty |

`basics.image` is not used: the brief asks for a sketch where a photo might go.

## How an experiment is filled in

A résumé has no aim, method, observations or conclusion. They are filled only with its own words, by a fixed rule, and a heading with nothing under it is not written.

| Heading | When the project has highlights | When it has only a description |
| :--- | :--- | :--- |
| Aim | the first sentence of `description` | not written |
| Method | `keywords`, and anything listed for it under `uses` | the same |
| Observations | the other sentences of `description`, then every highlight but the last | the whole `description` |
| Conclusion | the last highlight | not written, so there is no red box |

If your last highlight is not the result, put the one that is at the end of the list.

## What is worked out, and how

- **Where a method was used.** An experiment or log entry refers to a method when all the method's words stand together in it. Endings are ignored ("Waterfronts" finds "waterfront") and a last word such as "design" or "management" may be missing ("Planting design" finds "planted"). Names of three letters or fewer must match letter for letter. A doubtful match is left out: use `uses` to add one.
- **The sketches** are eight line drawings made in code: `curve`, `flow`, `vessel`, `plan`, `section`, `bond`, `belt`, `lens`. Words in the project choose one; with no such words they are taken in turn. They show no data, and their captions say so.
- **The drawing on the first page** has a funnel for each of the first three `skills` and a jar for the experiments. Without skills it has one unlabelled funnel.
- **The chart in the log** is drawn to the scale written under it. A current job runs to today and ends in an arrow; without scripts it runs one year past the last date in the log. At most the sixteen latest dated jobs are drawn.
- **Long texts** go on over the page after about 250 words, under "continued overleaf".

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experiments`, `log`, `methods`, `training`, `contacts` | Which flags there are, and their order. `owner` is always first. |
| `uses` | `{ "Project name": ["Skill keyword", ...] }` | Adds methods to a project that its text does not name. |
| `sketches` | `{ "Project name": "plan" }`, one of the eight names above or `"none"` | Chooses a project's drawing, or leaves it out. |
| `colors` | hex colours for `cover`, `page`, `grid`, `ink`, `red`, `pencil` | The cloth, the paper, its squares and the three pens. |

Values that are not valid are ignored.

Fonts: Kalam, Literata and Courier Prime, with Noto Naskh Arabic and Noto Serif Hebrew for those scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a page of 48 squares, 720px, with headings and dates in the margin and the flags down the right edge. The title is pressed into the cloth on the left.
- **Tablet (820px):** a page of 43 squares, larger flags and taller table rows, so everything can be touched.
- **Phone (390px):** the page is the screen. The flags stand along the top at 60px each with short names, and what was in the margin sits above its text.

## Without a mouse, motion or scripts

The flags are a tab list: arrow keys, Home and End move along them, Enter or Space opens one. With reduced motion every stroke is already drawn. Without scripts, and in print, all the parts follow one another in one long book; the flags are then plain links.

A right-to-left résumé has its flags on the left and its margin on the right. Text that Kalam has no letters for is set in a face of its own script.

## Differences from the brief

- Written pencil is a darker grey than `#7a7a78`, which is too faint for small text. Drawn pencil lines keep the brief's colour.
- Log entries refer to methods too, not only experiments.

## Not done yet

The words the notebook itself uses (Aim, Log, "see p.") are in English whatever language the résumé is in.
