# Periodic Table

A classroom wall chart of one person. Every skill, project keyword, interest and course of study is a cell in the familiar stepped outline, with the name in the notch along the top and two detached rows below for jobs and projects. Point at a cell and it lights like a gas in a tube, and so, more faintly, does everything it was used with. Full brief: [125-periodic-table](../../briefs/125-periodic-table.md).

## What it shows

| On the chart | Comes from | Left out when |
| :--- | :--- | :--- |
| The notch | `basics.name`, `label`, `location`; the first sentence of `summary`, then as much of the rest as fits | each part when it is empty |
| The enlarged sample cell | the cell with the most bonds, with a reading of its four parts | there are no cells |
| Top corners of the block | `education`, tagged with its years | there is none |
| The block | `skills`: one family for each area. A skill with no keywords goes to a family called "Skills" | there are none |
| "Project keywords" | `projects[].keywords` that are not already a skill | there are none |
| "Interests" | `interests` | there are none |
| First detached row | `work` | there are no jobs |
| Second detached row | `projects`, and `extras.sideProject` marked as a side project | there are none |
| The legend box | the families, and `email`, `url`, `profiles` | each half when it is empty |
| Notes under the chart | the rest of a long summary, `extras.why`, `how`, `outside`, `next` | each when it is empty |

A résumé lists no traits, so there is no family for them. `basics.image` is not used: the brief asks for no photo.

## What a visitor does

- **Points at a cell.** It lights in 150 milliseconds and cools over 400, so a sweeping hand leaves a trail. Its bonds light at a third of the strength, and the notch tells what the résumé says about it. If the notch has been scrolled away, the panel comes to the edge of the window farther from the pointer.
- **Clicks to pin it**, then follows the names in the panel from cell to cell. Unpin, Escape or a second click lets go.
- **Points at a family in the key** and sees the whole family light.
- **Taps**, on a phone or tablet. The key panel lies along the bottom.
- **Uses the keyboard.** The chart is one Tab stop; the arrow keys go to the nearest cell in that direction, Enter pins, Tab leads into the panel.

## Where every number comes from

Nothing is rated, weighed or estimated.

- **The number in the corner** is a place in one count of all cells, jobs and projects included, by date. A job, project or course has its own start date. A skill, tool or keyword takes the date of the earliest job or project that names it. What has no date comes after, in the order of the résumé (jobs, projects and courses from the last listed to the first, because a résumé lists the newest first).
- **`2021 · 2×`** on a skill or keyword: the year of the earliest dated job or project that names it, and how many jobs and projects name it. `listed` means none does.
- **Years** on a job, project or course are its own. An undated job shows its position, an undated project its first keyword.
- **Counts** in the key and the panel are counts of cells.

A résumé does not say which job used which skill, so its texts are read. A job names a skill when its name, position, summary or highlights contain the skill's words; a project, when its name, description, highlights or keywords do. Plural endings are ignored, a long word also answers to a longer form of itself ("architect", "architecture"), and either half of "this and that" will do. The words of one skill have to stand in the same clause. Words too general to prove anything, such as "design", "site" or "space", do not count by themselves. The `links` setting adds what the texts leave out.

- **Two skills are bonded** when one job or project names both. A skill that nothing names lights the ones listed under the same heading instead, and the panel says so.
- **A job and a project are bonded** when the job's text names the project. Failing that, when only one job was under way around the project's first year; the panel then says "Begun while at", not that it was made there.

**Symbols** are made from the letters of each name, no two alike, and never one that belongs to a real chemical element. A name ending in a number keeps it, small, beside the letters.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `education`, `skills`, `keywords`, `interests`, `work`, `projects`, `notes`, `contact` | What is shown. Remove one to hide it. The order is fixed. |
| `firstLight` | `true` or `false` | Whether the cells light once, in the order of their numbers, when the page opens. |
| `links` | an object: `{ "Skill": ["Employer or project as written in its name"] }` | Bonds a skill to jobs and projects whose text does not mention it. They count towards its number and its `×`. |
| `symbols` | an object: `{ "Skill": "Sk" }`, one to three letters or digits | Your own symbol for a cell. These are not checked against the real elements. |
| `colors.ground`, `colors.line`, `colors.text` | a hex colour, `#rgb` or `#rrggbb` | The wall, the ruled lines, the letters and the light of jobs and projects. |
| `colors.rose`, `colors.cyan`, `colors.amber` | a hex colour | Families one to three, solid, and four to six, dashed. |

Fonts: Sora, Inconsolata and Bitter (SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Any amount of content

- The outline is worked out from the number of cells. Ninety give the full one, eighteen columns by seven rows; twenty give twelve by four; a handful give one column with a foot. The cells grow as the columns get fewer.
- Six families at most. When there are more, the smallest skill areas share one called "Other skills"; the panel still names the area a skill was listed under.
- Past ninety cells a family folds into one cell that opens a list: the smallest that makes enough room, never the largest.
- A résumé without skills, keywords, interests or studies has no block, so its jobs and projects take the block instead of the detached rows. A résumé with a single entry gets one large cell.
- When the name, label and summary are mostly in a right-to-left script the chart is mirrored.

## Three widths

- **Desktop (1280px):** the full outline with the key panel in the notch. With few jobs and projects the legend box stands beside their rows.
- **Tablet (820px):** an outline of its own, ten columns wide and taller, with the key panel along the bottom.
- **Phone (390px):** one block for each family, four cells of 84px across, with the key panel along the bottom.

With reduced motion the cells switch on and off without warming or cooling, and the first light is left out. Without scripts the page is the family lists with every cell written out.

## Departures from the brief

- Names take two lines where the cells are large enough, and are cut with an ellipsis only after that. In the full eighteen-column chart they have one line of about twelve letters.
- After the first light, and whenever nothing is pointed at, the sample cell and its bonds stay lit, so that the chart shows what it does before anyone touches it.
- A detached row holds two cells fewer than the chart has columns, because its heading stands at its head.
- The family that folds is the smallest that makes enough room, not always the smallest of all: folding a family of two saves one cell.

## Not done yet

- Headings and the reading of the sample cell are in English whatever the language of the résumé.
