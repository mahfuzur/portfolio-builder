# Sketchbook

A spiral-bound sketchbook lying open on a green cutting mat. Drawings pencil themselves in, pages bend along a real crease, and the visitor can doodle on any page. Full brief: [007-sketchbook](../../briefs/007-sketchbook.md).

## What a visitor does

- Turns pages by scrolling, with the left and right arrow keys, with the index tabs, or by pulling a lower corner.
- Picks up a pencil, a coloured pencil or the highlighter from the mat and draws on a page. The marks stay with that page, in that browser only. The rubber clears the page it is pressed on.
- Points at a stop on the route, and a paper plane flies there.
- Points at a drawing to have it drawn again, or at a kind of skill to lift its pencil.

It has three layouts, chosen by the room there is:

- **Wide windows** (1280px): the open book, two facing pages, for as long as its writing stays large enough to read.
- **A tablet held upright** (820px; from 740px wide and 600px tall): one pad lying on the mat, bound along the top, with index tabs down its side and the pencils along the bottom. Each sheet holds a whole spread, drawing above and writing below, and flips up over the wire. The route winds down the full sheet with the plane over it. A sheet with little on it leaves the rest of the paper to the visitor.
- **A phone** (390px): the same pad filling the screen, with the tabs along the bottom, the route as a list, and the pencils behind a button.

## What it shows

| Spread | Comes from | Left out when |
| :--- | :--- | :--- |
| First page | `basics.name`, `label`, `location`, `summary` | never |
| How I work, or About me | `extras.how`, `why`, `outside` (or `interests`), `next`, and the end of a long summary | all are empty |
| On the side | `extras.sideProject`; it shares the spread above when there is room | it has no name |
| How I got here | `education` and `work`, oldest first. Past ten stops the earliest become one stretch labelled with its years | both are empty |
| Along the way | job summaries and highlights that do not fit on the route | everything fitted |
| One spread per project | `projects`: a full-page drawing facing the account. After eight, the rest go on an index page | there are no projects |
| The pencils I use | `skills`: the more keywords, the longer the pencil | there are no skills |
| Write to me | `basics.email`, `url`, `profiles` | all are empty |

Long text continues on the next page, on an extra spread with a `+` tab. `basics.image` is not used: this design never shows a photo.

The drawings are generic and say nothing about the person. A project or a job gets the sketch whose keywords match its title, then its keywords, then its description. When nothing matches, or the sketch is already used, it gets a thumbnail of boxes and arrows made from its name.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `route`, `projects`, `skills`, `contact` | Which spreads are bound in, and their order. The first page is always there. |
| `window` | `"auto"`, `"rooftops"`, `"hills"`, `"sea"` | The view from the desk on the first page. `auto` looks for a hint in the place, job title and summary, and otherwise picks one from the name. |
| `sketches` | `{ "Project name": "bridge" }` | Names the sketch for a project. |
| `colors.blue`, `colors.red`, `colors.yellow`, `colors.mat` | a hex colour, `#rgb` or `#rrggbb` | The blue pencil and links, the red pencil, the highlighter, and the mat. |

Names for `sketches`: `bridge`, `scales`, `map`, `letter`, `toolbox`, `plant`, `tree`, `house`, `boat`, `book`, `camera`, `music`, `cup`, `bread`, `shop`, `chart`, `window`, `phone`, `gears`, `bulb`, `lighthouse`, `clock`, `key`, `train`, `school`, `heart`, `flask`, `people`, `globe`, `rain`, `mountain`, `easel`, `parcel`, `greenhouse`.

## Fonts

Covered By Your Grace for titles, Nanum Pen Script for notes and Atkinson Hyperlegible Next for longer text. All three are under the SIL Open Font License. Nanum Pen Script has no accented letters, so an accented note is set in Covered By Your Grace. Noto Sans, Noto Naskh Arabic and Noto Sans Hebrew cover Cyrillic, Greek, Devanagari, Arabic and Hebrew, set at a slight slant.

The name is lettered by hand from outlines for A to Z with the common accents. A name with any other letter is written in the title face, or in Noto.

## Accessibility

Every page is in the document in reading order, and the large drawings have a text description. With reduced motion, pages swap without folding and drawings are complete. Tabbing to a link on another page opens the book there. Without scripts the pages are loose sheets, one under another. For right-to-left scripts the book is bound on the other side and turns the other way.

## Not done yet

- Chinese, Japanese and Korean text uses the visitor's own system font. The Noto faces for those scripts would add several megabytes to every site.
- The headings the book adds itself, such as "How I work", are in English whatever language the résumé is in.
- Drawing needs a mouse, a finger or a pen. From the keyboard a visitor can pick up a pencil and clear a page, but not draw.
- Doodles made in one of the three layouts do not show in the others, because the pages have different shapes. Turning a tablet on its side can change the layout.
- On a tablet or a phone the sheets turn by scrolling, by the tabs or with the arrow keys, not by pulling a corner. A sheet with more on it than fits scrolls before it turns.
- With more than about ten spreads, the index tabs in the book are less than 44px tall. They are full size on the pad, on a tablet and on a phone.
