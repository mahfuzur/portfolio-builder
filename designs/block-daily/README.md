# Block Daily

A compact daily paper built out of solid colour. Rectangles butt against each other with no gaps, and every section has a front page of its own. Full brief: [014-block-daily](../../briefs/014-block-daily.md).

## What a visitor does

- **Picks a section** from the tabs along the top. The page plans itself again in one step: for one frame there are only black keylines on paper, then the new section's colour floods in. The index block stands somewhere else on every page.
- **Uses the keyboard.** Arrow keys move along the tabs, Home and End go to the ends, and the number keys pick a section from anywhere on the page. The section is kept in the address (`#work`), so a link can open on it.
- **Presses "Read on"** where a story was cut to fit its block. The block widens to the full row, the others are planned again round it, and "Fold up" puts it back.

## At three widths

- **Desktop:** a sheet of twelve columns and six rows that fills the window. The lead takes six by four, most others three by two.
- **Tablet, held upright:** the same sheet turned, three blocks across and four down, with plans of its own.
- **Phone:** two columns. The lead goes across both, short stories stand side by side, and a story with more to say goes across.

## What it shows

| Section | Comes from | Hidden when |
| :--- | :--- | :--- |
| Profile | `basics.name`, `basics.label`, `basics.summary`, `extras.why`, `extras.how`, `extras.next`, `extras.sideProject`; the yellow strip is written from `basics.location`, the first job, the first school and `interests` | never; each block goes when its part is empty |
| Work | `work`, the first job as the lead | there are no jobs |
| Projects | `projects`, as equal blocks | there are none |
| Skills | `skills`, one block for each family | there are none |
| Background | `education`, then `extras.outside` (or `interests`) | all are empty |
| The black index block, on every page | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

An empty section has no tab, and the colours are handed out again in order. A page holds seven stories; the rest stand in a "More" block as headlines, which opens into short reports.

There is a page plan for every number of stories in every section, written as small letter maps in `plans.js`. Headlines are measured and set in the largest of five sizes that fits (`fit.js`).

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `profile`, `work`, `projects`, `skills`, `background` | Which sections have a tab, and their order |
| `colors.ink`, `colors.paper` | a hex colour, `#rgb` or `#rrggbb` | Text, keylines and the index block; the white blocks |
| `colors.sections` | a list of up to five hex colours | The colours handed out to the tabs in order. Text on them is set in ink or paper, whichever reads better |
| `colors.strip` | a hex colour | The strip of short items on Profile |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the page, tabs included, when the résumé is mostly in a right-to-left script |
| `words` | see below | The page's own words, for changing or translating them |

Words: `profile`, `work`, `projects`, `skills`, `background`, `tabs`, `about`, `why`, `how`, `next`, `side`, `away`, `short`, `more`, `count` (`{n} more`), `open`, `close`, `email`, `website`, `now`, and the patterns of the strip: `based`, `job`, `jobSince`, `jobThen`, `studied`. The defaults are at the top of `model.js`.

Fonts: Archivo Black, Archivo and Merriweather, with Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for other scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Without motion or scripts

With reduced motion the blocks do not arrive one by one and the keyline frame is left out; a change of section is instant either way. Holding an arrow key down does not flicker. Without scripts, or if they fail to load, every section stands in full under its coloured heading and the tabs are plain links to them.

## Not done yet

Where the design does something other than the brief asks:

- With few stories the blocks are larger than six by four and three by two, so that a page is never padded out.
- Projects have no lead, because the brief asks for equal blocks there. They are as near square as the window allows.
- Background sets each school as a story block, not as one strip of short dated items, and it also carries life outside work, so that a single school does not have to fill the page alone.

Missing:

- Chinese, Japanese, Korean and other scripts outside the fonts above use the visitor's own system font. Bundling those would add many megabytes to every site.
