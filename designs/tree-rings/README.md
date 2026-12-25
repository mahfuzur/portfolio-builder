# Tree Rings

A sawn disc of wood on a pale bench. Every ring is one year of the person's résumé, counted along a pencil line from the centre to the bark, and a paper tag tied to the disc says who the person is. Moving closer brings up single years, then knots, then a card that says what happened in one ring. Full brief: [142-tree-rings](../../briefs/142-tree-rings.md).

All of it is drawn in code. There is no photograph of wood.

## What the drawing means

- **A ring is a calendar year**, and there is one for every year between the first and the last the résumé dates. The first ring is the earliest dated year. The last is this year when a job or a course is still going on, and otherwise the last dated year.
- **Width is how much is recorded.** A ring is 6 units wide, and 4 wider for each job, course or project running that year and for each beginning or ending, up to 28. The whole disc is then scaled to fit the window. A wide ring is a year with more lines in the résumé, not a better one. Widths are exact on the pencil line; elsewhere the curves wander.
- **Dark wood is a year of study**, wherever it falls. Pale wood is every other year. The colour says nothing else.
- **A knot is a project**, in the ring of the year it was finished. One with a start and no end is in the ring of its start, and its card says "begun". All knots are the same size. A ring shows three at most; its card lists them all.
- **A pale ray is a skill.** A résumé does not say when a skill was used, so a ray starts in the first year of a job or project whose own words contain the skill, and runs to the last such year, or into the bark when that entry is still going on. A skill no dated entry names has no ray and is on the second tag. Set `skillYears` to state it yourself. The first 24 are drawn; the cards name them all.
- **Brackets along the line** are jobs (solid) and courses of study (dashed), placed to the month when the résumé gives one. An arrow in place of an end means still going on.
- **The pencil marks**: a tick for each year, a longer one and a number every five, a dot for a decade.
- **Quiet years** are plain, thin wood. Their card says that nothing in the résumé is dated that year, and no more.
- **These mean nothing at all:** the wobble of the rings, small differences of tone within one, the drying cracks, the pores and fibre, the marks of the saw and the shape of the bark. They come from the letters of the name, so a page always looks the same, and they stand for no event.

With no dates at all, the disc is a plain cut with no rings to count.

## What it shows

| Part of the résumé | On the disc | Left out when |
| :--- | :--- | :--- |
| `basics.name`, first sentence of `summary` (up to 170 characters, else `label`), `label` | the tag | only the name is always there |
| `basics.email`, `url`, `profiles` | the back of the tag, turned over by the link on it | all are empty |
| `summary` in full, `location`, `extras`, `interests` | the bark, one step outside the last ring | all are empty |
| `work` | brackets, their paper slips, and the card of the year each began | there are none |
| `education` | dark rings, dashed brackets, and the card of the year each ended | there is none |
| `projects` | knots, and the card of the year each was finished | there are none |
| `skills` | rays, and the cards of the first and last year named | there are none |
| anything without a year, or whose first year is still to come | a second tag | everything has a year |

`basics.image` is not used: the brief asks for a tag without a photograph.

## What a visitor does

| | |
| :--- | :--- |
| Point at a ring | It lights up all the way round and its year appears on the line |
| Press a ring or a paper slip | Goes to that year on the line and opens its card |
| Press a knot | Goes to the knot, which swells a little, and opens the card of its year |
| Wheel, pinch, or the two buttons | Three levels: whole disc, single years, one ring. Close in, resting on a ring turns the card to it |
| Drag | Moves an enlarged disc |
| Keyboard | Left and Right step inward and outward (Up and Down too), Home and End go to the centre and the bark, Tab goes from job to job, `+` and `-` change the scale, Escape steps back |
| All years as a list | The same words as an ordered list, newest first |

The list is always in the page for screen readers, and nothing is written only on the drawing.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | What is on the disc and in the list. A hidden part also stops adding years and width. `about` is the sentence on the tag and the bark; the name always stays. |
| `grow` | `true` or `false` | Whether the disc grows from the centre when the page opens. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | Which way the line is ruled. `auto` puts the tag on the right and rules leftward for right-to-left scripts. |
| `skillYears` | `{ "Skill name": "2016-2021" }` | States when a skill was used instead of looking for it in the text. `"2016-"` means still in use, `"2016"` one year. |
| `colors` | hex colours for `bench`, `heartwood`, `sapwood`, `lines`, `bark`, `pencil` | The palette. |

Values that are not valid are ignored.

Fonts: Crimson Pro and Jost (both SIL Open Font License), loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the tag hangs at the left, the disc is in the middle, and the names of jobs stand beyond the bark on the right, half above the line and half below. A card hangs from its ring.
- **Tablet (820px):** the tag is above with the second tag beside it, and the names stand in steps under the disc, each on a line dropped from its bracket. A card rises from the foot of the screen.
- **Phone (390px):** the same order, with the disc filling the width and up to four names under it. Closer in, the tag folds to the name.

When there are more jobs than room, the newest are named and a note says how many more are named closer in.

## Without motion, without scripts

With reduced motion the disc appears whole and the scale jumps between its levels. Without scripts, or if the canvas fails, the page is a still drawing of the same disc above the written list. Printing gives that page too.

## Not done yet

- The design's own words ("Going on", "Ring 8 of 18") are in English whatever the résumé's language.
- The brief says the bark is this year's. When nothing in the résumé is still going on, the rings stop at the last dated year and the bark, which holds the person's own paragraph, follows straight after it.
- The brief gives every ring 6 to 28 pixels. On the page these are proportions: a long career is scaled down to fit and a short one up.
- A job's name that is too long for its slip is cut there. It is whole on the card and in the list.
