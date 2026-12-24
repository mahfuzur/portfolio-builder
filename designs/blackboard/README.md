# Blackboard

One slate board in a wooden frame. Each part of the résumé is a lesson: written in chalk stroke by stroke, then wiped away by a felt eraser as the visitor scrolls to the next. The four chalks and the eraser in the tray work, so the visitor can draw on the board too. Full brief: [002-blackboard](../../briefs/002-blackboard.md).

## What it shows

| Lesson | Comes from | Left out when |
| :--- | :--- | :--- |
| Hello | `basics.name`, `label`, `location`, the first paragraph of `summary` | never |
| `why`: "Why?" and an answer | `extras.why`, then the rest of `summary`. With no `why` the question is "Who?" | both are empty |
| `path`: the career line | `education` (each with a drawn cap) and `work`, oldest first | both are empty |
| `life`: life outside work | `extras.outside`, and a drawing for each of the first four `interests` | both are empty |
| `side`: on the side | `extras.sideProject` | it has no name |
| `how`: how I work | `extras.how`, one drawn step per sentence, and `extras.next` | both are empty |
| `work`: worked examples | `projects`, with `skills` as a glossary | both are empty |
| `turn`: "Your turn." | `basics.email`, `url`, `profiles`, and a space to draw in | the links go when there are none; the drawing space stays |

- The career line runs across the board and flies a paper plane from job to job as the page scrolls. Past six stops it wraps to another row. On a tablet or a phone it runs downward.
- Up to four stops have their highlights beside them. With more, the highlights get a board of their own, "What I did there".
- Six projects are worked on the first board; the rest continue on a second. Each shows its description (whole sentences, up to about 220 characters) and its **first** highlight. Later highlights are not shown.
- Own words are handwritten in one of three sizes by length. Past 220 characters they are set in the reading face.

## What a visitor can do

- Scroll, or jump to a lesson from the rail at the top.
- Draw anywhere with one of four chalks and wipe with the eraser, including the teacher's own writing. "Write it again" then appears in the tray. With a mouse the white chalk is already in hand; on a touch screen it waits in the tray until tapped, so it never blocks scrolling. Escape puts it down.
- Save the last board as a picture. The button is on the "Your turn." board, so leaving `turn` out of `sections` removes it. Nothing drawn leaves the browser.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `greeting` | text, up to 40 characters | The blue word on the first board. |
| `sections` | any of `why`, `path`, `life`, `side`, `how`, `work`, `turn` | Which lessons are taught after the greeting, and their order. |
| `colors.slate`, `white`, `yellow`, `blue`, `pink` | a hex colour, `#rgb` or `#rrggbb` | The board and the four chalks. The writing, the drawings, the visitor's own marks and the saved picture all follow. |
| `figures` | `{ "Name of a project or interest": "figure" }` | Chooses the drawing for an item by hand. |

Without `figures`, a drawing is matched to the words of the title, then to the keywords and description. A project that matches nothing gets a numbered box, a hobby a star. The figures: `checklist`, `blocks`, `magnifier`, `scales`, `pin`, `book`, `bulb`, `chart`, `gear`, `plant`, `wave`, `house`, `speech`, `people`, `cup`, `note`, `camera`, `pencil`, `screen`, `trail`, `heart`, `envelope`, `parcel`, `bicycle`, `flask`, `cloud`, `ball`. The matching words are English.

## Fonts

Schoolbell (Apache License 2.0) and Andika (SIL Open Font License). The handwriting on the board is a stroke alphabet of the design's own, close to Schoolbell; it covers Latin letters with their accents. Titles in another script are wiped on in the reading direction, in Noto Sans, Noto Sans Arabic or Noto Sans Hebrew (SIL Open Font License).

## How it is made

`lessons.js` turns the résumé into boards. `index.jsx` lays them out as ordinary text, which is what a screen reader reads. `engine.js` measures that text and draws it on canvases, using `alphabet.js` (letters as strokes), `figures.js` (the drawings), `live.js` (the two that move) and `chalk.js` (the grain). With reduced motion every board is already written and there is no wiping. Without scripts the text and a printed copy of each drawing show.

## Not done yet

- Chinese, Japanese, Korean and other scripts not named above use a face already on the visitor's device, because those fonts are too large to ship with every page.
- For right-to-left scripts the text and its writing direction are right, but the boards themselves are not mirrored.
- The fixed words ("How I got here", "Your turn.") are English only, apart from the greeting.
