# Pulp Paperback

A mass-market paperback that has been read on trains for thirty years, lying on an old carriage seat. It opens at a click, its pages turn in the hand, and any top corner can be folded down to keep a place. Full brief: [019-pulp-paperback](../../briefs/019-pulp-paperback.md).

## What a visitor does

- **Opens it.** Click or drag the cover. It is heavier than a page, and the crease beside the spine catches the light as it swings.
- **Turns pages.** Click an outer edge, drag from it, or use the arrow keys, Page Up and Page Down. Home, End and Escape go to the two covers. On a phone, tap the right half to go on and the left half to go back, or swipe.
- **Folds a corner.** Click the top outer corner of a page. The fold leaves a numbered notch on the fore-edge, and the notch flips back to it. Folds are kept in the browser.
- **Jumps.** A line in the contents riffles six leaves and lands on its chapter. An address ending in `#chapter-2`, `#contents` or `#back` opens the book there.
- **Asks for large print.** Two paper slips stick out of the foot of the book: one goes to the contents, the other sets the type at 20px and makes up the pages again.

## What it shows

| In the book | Comes from | Left out when |
| :--- | :--- | :--- |
| Title | `basics.label`; without one the newest job's `position`, then a school's `area`, then the first skill, then the name | never |
| Author line | `basics.name` | the name is already the title |
| Strapline, on both covers | the first sentence of `basics.summary` (or `extras.why`) that has 130 characters or fewer | both are empty |
| Contents | every part below, fourteen lines a page | there is nothing to list |
| Also by this author | `skills` | there are no skills |
| "To Begin With" | `basics.summary`, `extras.why` | both are empty |
| A chapter per job, oldest first | `work`. The chapter is named after the post, or after the employer when the same post was held twice. | there are no jobs |
| Interludes, in italics | `projects`, each after the job that had begun when it started; undated ones are shared out evenly. Also `extras.sideProject`. | there are none |
| "How It Is Done", "After Hours", "What Comes Next" | `extras.how`, `extras.outside` (or `interests`), `extras.next` | empty |
| About the author | `education`, `basics.location` | both are empty |
| Back cover | the rest of the summary as a blurb, `basics.email` on the sticker, `basics.url` and `basics.profiles` as links | each part that is empty |

A job with no text is a chapter opening and an ornament, nothing more: the book does not write sentences for it. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `cover` | `"auto"`, `"street"`, `"window"`, `"road"` or `"door"` | The cover painting: a lamp-lit street, a lit window, a road toward a low moon, a door ajar. `auto` picks one from the name. |
| `largePrint` | `true` or `false` | The type size the book starts in. A visitor's own choice is remembered and wins. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `extras`, `contact` | Which parts are bound in. Remove one to leave it out. The order of the book does not follow this list. |
| `colors.page`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The paper and the type. |
| `colors.red`, `colors.yellow`, `colors.teal` | a hex colour | The three paints of the covers. |
| `colors.crease` | a hex colour | The worn white of the crease, the scuffs and the light lettering. |

## Fonts

Bowlby One, Libre Baskerville and Oswald, with Noto Serif, Noto Naskh Arabic, Noto Serif Hebrew, Noto Serif Devanagari and Noto Serif Bengali inside, and Noto Sans, Noto Sans Arabic and Noto Sans Hebrew in black for the cover title. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- Pages are made by measuring the set text in the browser, so they differ between a phone and a desk. Folds are kept by place in the text, not by page number, and move with it.
- The text is in the document once as continuous articles. The pages on screen are a second, hidden printing of it. Tabbing to a link turns the book to the page that link is on and rings it there.
- A tablet held upright shows two facing pages, slimmer than on a desk, and the closed book lies nearer.
- A chapter's opening page has no running head on the right, as in a printed book.
- When the last page would face an empty one, a short note on the type fills it. It speaks only about the book.

## Not done yet

- Chinese, Japanese and Korean use the serif and black sans faces on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The book's own words ("Contents", "Also by", "How It Is Done") are in English only, also in a book bound on the right.
- The brief sets a long title on three lines at most before the size drops. A title that would be under a twelfth of the cover's width at three lines takes more lines instead, up to seven, so that it still reads as a title.
- On a phone and a tablet the contents hold fewer than fourteen lines a page, so that each line is 44 pixels tall. In large print a line can be taller still.
- With more than about fifteen folded corners on one side, the notches on the fore-edge stand closer together than 44 pixels.
