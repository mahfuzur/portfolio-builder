# Showreel

A studio's reel, cut for the web. A widescreen frame stands between two black bars, and each job and project gets the whole frame for its turn: one flat colour, a slowly looping graphic of plain forms and a title in very large capitals. Scrolling is the jog wheel. The wipe between two showcases follows the hand, so it can be stopped halfway or run backwards. Full brief: [065-showreel](../../briefs/065-showreel.md).

## What a visitor does

- **Scrolls** to run the reel. Jobs change by a white bar that pushes the last picture out, projects by a clock hand, and parts of the résumé by an iris.
- **Drags along the line** in the lower bar to scrub, or presses a chapter mark to go straight to a scene.
- **Presses a strip on the slate.** Each strip is a slit onto one showcase's own graphic, and leads to it. Under the pointer it widens and starts to move.
- **Presses "Read more"** for the whole text. The reel pauses and a panel slides over half the frame. Close, Escape or a click beside it goes back.
- **Uses the keyboard.** Space and the arrow keys go one scene on or back (and one screenful at a time through the closing credits), Home and End to the ends. Tab brings the reel to whatever scene holds the next link.
- **Replays the reel** from the end card: the bars close in and the iris opens again.

## What it shows

| Scene | Comes from | Left out when |
| :--- | :--- | :--- |
| The slate | `basics.name`; the first sentence of `basics.summary`; `basics.label`, `basics.location` and the number of showcases; one strip per showcase | never; each piece when it is empty |
| About, black on white | three large lines, each the first sentence of `extras.why`, `extras.how`, `extras.next`, then further sentences of the summary, then `extras.outside` or `interests`. "Read more" has all of them in full | there is nothing beyond the slate's sentence |
| A showcase per job, on blue | `work`: the position as the title, then years, employer and the first highlight (or the summary) | there are no jobs |
| A showcase per project, on pink, yellow and green in turn | `projects`, then `extras.sideProject`: years, keywords and the first highlight (or the description) | there are no projects |
| Credits | `skills` in columns, then every job and project that got no showcase, as plain lines | all are empty |
| School | `education` | it is empty |
| The end card | `basics.email`, `basics.url`, `basics.profiles` and the replay button. It says "Write to me", "Find me here" when there is no email, or "The end" when there are no links | never |

- At most eight showcases. When there are more jobs and projects than that, jobs get four, projects get four, and either gives its spare places to the other. They are taken in the résumé's order.
- Each graphic is drawn from the title: the title sets its counts, angles, speeds and centre. There are eight kinds, and no two showcases in a reel share one.
- Type is white on blue and pink, where the graphics only go darker, and black on yellow and green, where they only go lighter. So words can be read over any part of a picture.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are shown, and in what order. The slate is always first and the end card always last; without `contact` the end card has no links. |
| `showcases` | a whole number from 1 to 8 | The most showcases in the reel. The rest run in the closing credits. |
| `media` | an object, such as `{ "Title of a project": "https://example.com/clip.mp4" }` | A still or clip of your own in place of a showcase's graphic. The key is the title as shown. The address starts with `https://`, `http://` or `/`. Files ending in mp4, webm, mov or m4v play as silent loops. The picture is printed in the showcase's own colour. |
| `colors.black`, `colors.white` | a six-digit hex colour | The bars, the slate and the type. |
| `colors.blue` | a six-digit hex colour | The ground of the jobs. |
| `colors.pink`, `colors.yellow`, `colors.green` | a six-digit hex colour | The grounds of the projects, in turn. Type turns black or white to suit. |

Fonts: Syne, Space Grotesk and Space Mono (all SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts at their heaviest.

## Widths

- **Desktop (1280px):** the 2.39 to 1 frame across the full width. Title along the bottom, credits at the top right.
- **Tablet (820px, upright):** 2.39 to 1 would leave a thin strip, so the frame is cropped square. The strips on the slate lie across its top, and titles are drawn taller.
- **Phone (390px):** a four by five upright crop. Titles stack and are drawn taller still, and the credits move into the lower bar. In the line at the foot, one touch target covers a whole chapter.

Low windows, such as a phone on its side, get a lower frame and smaller credits.

With reduced motion the wipes become cuts, the opening is skipped and the graphics hold still. Without scripts the page is the same scenes as a stack of coloured cards, each with its full text under it. In right-to-left scripts the layout mirrors and the bar and the clock hand run the other way.

## Files

`model.js` turns the résumé into scenes, `fit.js` fits the lettering to the three crops before the page is drawn, `Art.jsx` draws the graphics, and `reel.js` turns the scroll position into wipes.

## Departures from the brief

- The brief asks for white type. On yellow and green white cannot be read, so type there is black. Black letters cut off by the black bar would run into it, so only white titles are cropped by the frame edge; black ones stand just above it.
- Syne's heaviest weight is very wide, so titles are stretched upwards to fill the frame, more on narrower crops.
- The about card is black on white rather than white on black, to set it off from the slate.

## Not done yet

- The words of the design itself ("Read more", "Studied at", "Write to me") are English only.
- Titles of more than 40 characters keep to two lines in the wide crop as the brief asks, but take up to five on tablet and phone, where two would be too small to read.
- On a phone, more than four links on the end card are shown by name alone.
