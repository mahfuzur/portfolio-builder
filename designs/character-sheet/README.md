# Character Sheet

A printed form of the kind players of tabletop adventures fill in by hand, filled in here with somebody's real life. The form is printed in teal, everything on it is pencilled, and the counter near the top adds up a career one month at a time. Full brief: [094-character-sheet](../../briefs/094-character-sheet.md).

## What a visitor does

- **Runs down the posts.** The digit windows roll to the months of work done by the end of each one, the year boxes are filled or rubbed out to match, and the attributes roll to what had been used by then.
- **Rests on anything pencilled.** The highlighter slides to it and the notes explain it in full.
- **Clicks to pin a note**, so that the pointer can travel to its link. Clicking again, `Let go` or Escape releases it.
- **Turns to the second sheet** by the corner that sticks out, when there are more than ten posts or ten quests.
- **By keyboard:** Tab fills the notes, Enter pins and moves to them, Escape goes back to the entry.

## What it shows

| On the form | Comes from | Left out when |
| :--- | :--- | :--- |
| Name plate: Name, Class, Home ground, Motto | `basics.name`; `basics.label`, or the newest job title; `basics.location`; the first sentence of `basics.summary` | the name is always there; each other line when it is empty. A first sentence over 190 characters goes to Background instead |
| Experience | the dates in `work` | no job has a start date |
| Posts held | `work` | there are no jobs |
| Quest log | `projects`: `highlights` are objectives, the first sentence of `description` is the outcome. `extras.sideProject` is the side quest | both are empty |
| Attributes | `skills`, six at most. With more, the sixth is "Other" | there are no skills |
| Inventory | the `keywords` of every skill, one to a slot, twelve at most. With more, the twelfth slot holds the rest | there are no keywords |
| Background | the rest of `summary`; `extras.why`, `how`, `outside` (or `interests`) and `next`; `education` as Training | all are empty |
| Send a message | `basics.email`, `basics.url`, `basics.profiles` | there are no links |

The other panels close up when one is missing. `basics.image` is not used. More than five quests are kept to a line or two each, with the rest in the notes.

## How the figures are counted

Nothing is rated. Every figure is a count, and its note says of what.

- **A month is one point.** The first and last month of a post both count. The month we are in does not, because it is not over.
- **Months shared by two posts count once**, at the one that began first. The note of the other says how many it shares.
- **A date with only a year** is read as January of that year, or as December when the post began and ended in one year. The tally then says "give or take".
- **An attribute's value** is the number of posts and quests that name the skill or one of its keywords. Endings are forgiven ("Waterfronts" finds "waterfront"), meanings are not. When nothing names it, its window shows a dash.
- The page counts to the month it is opened in, not the month it was built.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `posts`, `tally`, `quests`, `attributes`, `inventory`, `background`, `message` | Which panels are on the form. Their places are the form's own. The tally needs `posts`. |
| `uses` | `{ "Skill or keyword": ["Employer", "Project"] }` | Where something was used, instead of looking for its words. An empty list means nowhere. |
| `drawings` | `{ "Keyword": "camera" }` | The drawing in a slot, instead of the one its words choose. The forty names are the keys of `DRAWINGS` in `drawings.jsx`. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the form for a name in Arabic or Hebrew. |
| `colors` | `sheet`, `form`, `pencil`, `mark`, `highlight`, `desk`, each a hex colour, `#rgb` or `#rrggbb` | The palette. |

## Widths

- **Desktop (1280px):** three columns with the notes and an eraser beside the sheet. The sheet grows to the brief's 1100px from a window of about 1460px; at 1280px it is 922px, to leave the notes room.
- **Tablet (820px):** broad bands across the sheet, posts as a table, quests two abreast. The notes are a slip along the bottom edge of the window.
- **Phone (390px):** one column. A note opens under the entry tapped, and the tally stays at the top of the screen while the posts are read.

With reduced motion the digits change at once. With scripts off, every note is printed under its entry and both sheets lie open.

## Fonts

Alegreya Sans SC for the form, Patrick Hand for the pencil, Alegreya for the notes, and Noto Sans with its Arabic, Hebrew, Bengali and Devanagari families for those scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- Chinese, Japanese and Korean use a Noto face only if the reader has one, and otherwise their own system font. Loading one would add several megabytes.
- The form's own words are in English whatever the résumé's language, and the drawings are chosen by English words; other keywords get a satchel, a key or a lantern unless `drawings` says otherwise.
