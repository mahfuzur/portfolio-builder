# Rock Strata

A geological cross-section. The person's name stands on a line of turf; below it the page is one measured column of rock, newest post at the top, oldest at the bottom, logged the way a field geologist logs a cliff. Full brief: [131-rock-strata](../../briefs/131-rock-strata.md).

## What it shows

| Part of the résumé | In the section | Hidden when |
| :--- | :--- | :--- |
| `basics.name`, `label`, `location`, first sentence of `summary` | standing on the turf | only the name is always there |
| the rest of `summary` | a plate in the topsoil | the summary is one sentence or empty |
| `work` | the beds, one per job | there are no jobs |
| `projects` | fossils in the bed they share most time with | there are no projects |
| `skills` | the range chart beside the column, and the ranges in the key | there are no skills |
| `education` | the crystalline basement | it is empty |
| `extras`, `interests` | field notes under the column | all are empty |
| `email`, `url`, `profiles` | the key | all are empty |

The far cliff on the first screen is the same column seen from outside: the same beds, in the same order and proportion.

## What the drawing means

- **Thickness is time.** A bed is 120px thick for every year the job lasted. No bed is thinner than 220px, and one whose writing needs more room grows. The ruled scale beside each bed tells the truth about it: its year marks are spread over the height the bed really has, and its blocks are solid ink where the bed is to scale and pale where it is drawn thicker than its time. A job without dates has a blank, hatched scale.
- **Depth is date.** A fossil is set as near to the middle of its project's years as the writing above it allows. It has one rib, vein, bone or segment for each letter of the project's name (7 at least, 26 at most, 14 for the segmented shell). Its kind only alternates.
- **A wavy line is a break** of two months or more in which no job on the résumé was running. **A toothed line** joins two neighbouring posts held at the same time for two months or more. A date given only as a year could be any day of it, so breaks and overlaps are only drawn when they are certain, and their length then reads "at least".
- **The rock type only alternates** (sandstone, shale, mudstone, limestone, conglomerate, siltstone). The key names the posts in each.
- **Loose finds.** A project with no date, or one that falls outside every job, is not put in a bed. It is listed under the column instead.
- **Ranges.** A résumé does not say which skill was used where. A skill is given a bed when the bed's own words (title, summary, points, and its projects with their keywords) contain the skill's name or one of its keywords. A skill found nowhere is a dashed line, and the key says "Listed, but not named in any post". Use `ranges` below to state it yourself. The chart has room for eight skills, those with a range first; the key lists them all. If the résumé has a single group of skills, each keyword gets its own bar.

## What a visitor does

Scrolls. When a bed reaches the middle of the screen the bars of the skills used in it stay dark, along their whole length, and the others fade. The pattern in each bed lags behind the page and the fossils run a little ahead; the far view falls behind at half speed as the turf rises over it. Every year on the scale is a link that brings that year to the middle, and the topsoil lists the beds to jump to.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts are shown. Their order is fixed by the drawing. `contact` is the links in the key; the key itself always closes the column. |
| `ranges` | `{ "Skill name": ["Employer or position", …] }` | States which jobs used a skill, instead of looking for it in their text. Names as written in the résumé. |
| `yearHeight` | a number from 60 to 300 | Pixels to the year. |
| `colors` | hex colours for `paper`, `ink`, `sandstone`, `shale`, `clay`, `bedrock` | The palette. The other three rocks are mixed from these. |

Values that are not valid are ignored.

Fonts: Vollkorn and Saira Condensed (both SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the column is 760px, with the scale on its left and the range chart on its right, and each meeting of beds is carried a little way into the margins. The cliff stands to the right of the name.
- **Tablet (820px):** the same column fills the width, with larger type and 44px targets, and the name grows to take the taller sky.
- **Phone (390px):** the scale is a 28px rail on the left edge and the rock runs off the right edge. The range chart becomes chips in each bed, which lead to the skill in the key. The far view has a strip of its own above the words. Fossils sit on top of their labels.

Right-to-left résumés mirror the whole page, so the scale and the range chart change sides.

## Not done yet

- The design's own words ("Dig to", "Field notes", "Used in two posts") are English only.
- Letters that Vollkorn does not have use the visitor's own serif.
- With scripts off, the page is complete, but a current job reaches only to the month the page was built, fossils are in order without being lowered to their years, and a bed that its writing has stretched is not marked as such.
