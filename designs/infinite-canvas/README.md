# Infinite Canvas

Everything the person has to say, written on one very large board, and the page is a view onto it. From far off there is a name, a handful of clusters outlined in marker, and arrows between them. Reading means going closer: cluster titles give way to cards, cards to sentences, and beside some sentences are handwritten notes a fifth of their size. Full brief: [192-infinite-canvas](../../briefs/192-infinite-canvas.md).

The board is ordinary page text. The outlines, loops and arrows are drawn in code, always in the same way for the same résumé. It is not a copy of any whiteboard application.

## What a visitor does

| | How |
| :--- | :--- |
| Go closer, or back | Roll the wheel, pinch, or press `+` and `-`. The scale changes about the pointer |
| Move the board | Drag it, press the arrow keys, or press on the small map |
| Go to a cluster | From far off press it once. Closer in, a double press frames the card under the pointer, or its notes |
| Go to a depth | The words *titles*, *cards* and *notes* on the depth line |
| Be taken round | *Next*, or `N`. `P` goes back. A cluster too big to read at once is shown a screenful at a time |
| See all of it | `0`, or `Escape` |
| Read it as a page | *As a page*: everything in one column, at one size |

With a keyboard, Tab goes from card to card in reading order and the view flies to whatever has focus; a card's notes are the stop after it. Tab leaves the board at both ends. At the furthest view, rolling further out is left to the page around this one.

## Three depths

- **Titles.** The name, the cluster titles, and each card as its own name in large letters.
- **Cards.** What was done, when, and in which words. The cluster title has thinned to a watermark.
- **Notes.** The card thins in turn, but only while its notes are in view, so there is always something to read.

Sentences, labels and notes too small to read are not shown at all; they come up as the view comes closer.

## What it shows

| On the board | Comes from | Left out when |
| :--- | :--- | :--- |
| The middle: name, a line, one sentence, a paragraph closer in | `basics.name`, `label`, `location`, `summary` | each on its own |
| Its notes | `extras.why`, `extras.how` | both are empty |
| Work, to the east: cards joined in date order, oldest first | `work`; the notes are its `highlights` | there are no jobs |
| Projects, to the south: the parts of a project with arrows into its title | `projects`: `keywords` are the parts, `highlights` the notes | there are none |
| Skills, to the west: words in loops | `skills`, a loop for each group | there are none |
| Education, north-west | `education` | there is none |
| Also, south-west | `extras.sideProject`, `extras.outside` (with `interests` as its notes, or in its place), `extras.next` | all are empty |
| Contact, north-east, boxed twice | `basics.email`, `url`, `profiles` | all are empty |

`basics.image` is not used: the board is words and lines.

## What the arrows claim

An arrow says what it stands for, and the notes at both ends say the same in words.

| Arrow | Drawn when |
| :--- | :--- |
| Job to job, with a year | Both jobs have a start date. The year is the later one's start |
| School to first job | The last course ended in or before the year the first job began |
| Project to job, *named in this job* | One names the other in its own text |
| Project to job, *in the same years* | Neither does, and the project's dates fall inside exactly one job |
| Skill to job or project, *named here* | The skill's full name is written there. "Waterfront" and "Waterfronts" are the same |
| Skill to project, *a keyword here* | One of the project's keywords is that skill, or half of a double name: "Drainage" for "Grading and drainage" |
| The name to a cluster | Always; it only says what the cluster is |

Highlighted skills are the ones found somewhere. At most two arrows are drawn for a skill and eight for all of them; the notes name every link. Use `links` when the résumé puts it in other words.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `work`, `projects`, `skills`, `education`, `also`, `contact` | Which clusters are on the board. Their places do not change. |
| `opening` | `true`, `false` | Whether the view starts on the sentence and draws back. |
| `notes` | `{ "Employer, project, school or skill group": ["An aside."] }` | Your own margin notes, added to that card. Use your own name for the middle. |
| `links` | `{ "Skill": ["Employer or project"] }` | Says where a skill was used, instead of what is found in the text. An empty list means nowhere. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `rtl` turns the board over: east and west change places and rows run the other way. `auto` does so when the name is in a right-to-left script. |
| `colors.board`, `dots`, `ink`, `blue`, `red`, `highlighter` | a hex colour | The surface, its dots, the lettering, the two markers and the highlighter. Keep `ink` dark: the cards are white. |

Fonts: Onest for the lettering and Caveat for the marker (SIL Open Font License), loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Widths

The board is laid out again for each, never scaled to fit.

- **Desktop (1280px):** a wide board, cards in rows of four, the map and buttons in the corner.
- **Tablet (820px):** an upright board. West stays left and east stays right, but they stand below the name; cards in rows of three; the controls run along the foot.
- **Phone (390px):** opens on the name. One column of cards, or two of narrower ones when there are more than three. Every control is 48px or more. A fingertip on a link that is still too small goes closer instead of following it.

A phone on its side gets the wide board with two cards to a row and one low bar.

## Without scripts, and with less motion

The page the server sends is the plain one: name, then each cluster, one column, notes included. That is what a visitor without scripts reads and what a printer gets, and *As a page* shows it to anyone. Screen readers get the same order on the board. With reduced motion the opening is skipped and every move is a cut.

## How it is made

`model.js` turns the résumé into cards, notes and links. `measure.js` sizes the lettering and measures what CSS has laid out, `plan.js` places the clusters and routes the arrows, `ink.js` draws the lines. `view.js` is the camera and the hands, `Board.jsx` the text, `Dock.jsx` the controls.

## Not done yet

- The brief has rows of four at every width. Below desktop that would leave the cards too small to read when a cluster fills the screen, so there are fewer.
- It asks for contact links that can be tapped from the far view. That works with a mouse on a desktop; on a phone the whole cluster takes the tap and the links are a finger high once it is framed.
- On an upright board the arrow from school to first job is not drawn, because the name stands in its way. The note on the school still says it.
- An arrow whose label finds no clear space is drawn without one. In the crowded middle of a large résumé that can happen to an arrow from the name.
- On a phone's furthest view of a long résumé a very long card name is only about five pixels high. The cluster titles are what is read there; the name comes up one step closer.
- The board's own words ("Work", "named here", "Next") are in English for every résumé.
