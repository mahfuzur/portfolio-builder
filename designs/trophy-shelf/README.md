# Trophy Shelf

A collector's display room kept as software: green baize, brass fittings, glass. A list of engraved plates runs down the side, one for each job, project and course. The pane beside it shows the plate that is chosen: a banner engraved from its title, its story, and a shelf with one medallion for each thing done there. Full brief: [078-trophy-shelf](../../briefs/078-trophy-shelf.md).

## What it shows

| Part | Comes from | Hidden when |
| :--- | :--- | :--- |
| Name plate | `basics.name`, `basics.label`, the first sentence of `basics.summary` (or of `extras.why`) | never; the lines under the name go when empty |
| "The collector", the first entry | `basics.summary`, `extras.why`, `how`, `outside` (or `interests`), `next`, `skills` | all are empty |
| The collector's own medallion | `extras.sideProject` | there is none |
| Entries tagged Work | `work`; one medallion for each of `highlights` | there are no jobs |
| Entries tagged Project | `projects`; one medallion for each of `highlights` | there are no projects |
| Entries tagged Study | `education`; the qualification is the medallion | there is none |
| Skill chips | `skills` keywords, then `projects` keywords | no entry mentions the skill |
| The bell | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

An entry with no highlights shows its story and no shelf; the engraving grows into the room that is left. A shelf holds twelve medallions, then a disc that reads "and more". Past twenty entries the list is grouped by the decade an entry ended in.

## What a visitor does

- **Reads.** Medallions stand dull until their entry has been open for a moment with its shelf in view, then warm to brass from left to right. "The whole collection", on the first page, fills with brass as entries are read. Nothing is counted or scored, and nothing is remembered after the page is closed.
- **Filters.** By kind, by a span of years and by skill, in any combination. The pane becomes one long shelf of every medallion that matches, grouped by entry, with the entry's other medallions small and dull beside it. Brass dots in the list count the medallions a skill earned there. A choice that would leave nothing cannot be pressed.
- **Rings** the bell for the contact links.

Arrow keys, Home and End move through the list. Escape shuts the bell and, on a phone, the pane.

## How a skill finds its medallions

`model.js` works it out from the résumé alone. A medallion belongs to a skill when its own sentence names the skill, or when the entry is a project filed under it as a keyword. Endings are ignored ("Waterfronts" finds "waterfront") and so are words like "design" that suit any trade. An entry whose story mentions the skill, but none of whose achievements do, stays in the list without dots and is given under "Also named in". Skills no entry mentions are listed on the first page as plain words.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `study`, `skills`, `contact` | What the collection holds. The order is fixed: newest first. |
| `reliefs` | `{ "Entry name": ["bridge", "leaf"] }` | The relief on each medallion of that entry, in order. One of `star`, `key`, `bridge`, `leaf`, `wave`, `hill`, `tower`, `anchor`, `compass`, `bird`, `book`, `gear`. The side project's name works too. Those not given are picked by a word in the sentence, or else by its hash. |
| `felt` | `true` or `false` | The grain on the baize. |
| `colors.baize`, `pane`, `ivory`, `brass`, `bronze`, `red` | a hex colour | Ground, pane, text, lit metal, unlit metal, active filter. |

Values that are not valid are ignored.

Fonts: Barlow Condensed and Barlow (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a list 320px wide beside the pane, each scrolling on its own. Skill chips take two rows, the rest behind "more".
- **Tablet (820px):** a list 284px wide, 44px targets, two medallions to a board, entry names above their part of the long shelf.
- **Phone (390px):** the list is the first screen, with skill chips that scroll sideways. An entry slides over it, with a way back at the top. Each medallion has its own board with its sentence beside it. After a filter, "See them on one shelf" opens the long shelf.

Right-to-left résumés put the list on the right. With reduced motion medallions switch without a halo and the pane does not slide. Without scripts every entry is printed in full, one after the other, with its medallions lit.

## Not done yet

- The brief wants glow to be the only movement and also wants the pane to slide on a phone. It slides there and nowhere else.
- The red of an active chip is deepened until ivory text on it reaches 4.6 to 1. The brief's red is used for its border and glow, and "All" is marked in brass because it is not a filter.
- The side project stands with the collector, so the Projects filter does not include it.
- Scripts that Barlow does not cover use the visitor's own Noto or system font.
- Skills are matched by words, so an achievement that describes a skill in other words is not found. The relief hints know English only.
- The words the design adds itself ("The collector", "Work", "Ring for contact") are in English.
- On a phone the browser's back button leaves the page instead of closing the pane.
- Looked at only in Chrome.
