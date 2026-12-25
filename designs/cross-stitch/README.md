# Cross-Stitch

A linen sampler that somebody has started. The border is finished, the name is worked in red capitals with the needle still parked beside it, and everything else is only charted in faint grey crosses. Rest on a charted picture and it is stitched while you watch, cross by cross and colour by colour, while a card of plain text is pinned next to it. What has been stitched stays, so the sampler fills up. Full brief: [169-cross-stitch](../../briefs/169-cross-stitch.md).

## What it shows

| On the linen | Comes from | Left out when |
| :--- | :--- | :--- |
| The name | `basics.name` | never |
| The paper tag | `basics.label` (or, with no label and no summary, the newest job), the opening of `summary`, `location` | they are empty; the line that says what to do stays while there is anything to stitch |
| A house | the whole `summary` and `extras.why` | both are empty, or there is no more than the tag already says |
| Scissors, a tree, a bird | `extras.how`; `extras.outside` (or `interests`); `extras.next` | each when it is empty |
| Buildings, with stitched years | `work`, one each | there are no jobs; an undated job has no years |
| Objects | `projects`, then `extras.sideProject` | there are none |
| The alphabet | `skills`: every letter holds the skills that begin with it, each with its group. Letters nobody needs stay a faint chart | there are none |
| Books, with stitched years | `education` | there is none |
| The signed corner | first and last initial; `basics.email`, `url`, `profiles`, always readable | there is no email, website or profile |

A section holds eighteen cells. With more items the eighteenth is a basket, and its card has all the rest in full. Pictures are chosen by a hash of the title. When two items of a section ask for the same one, the second gets the next that is free, and once all are used they come round again in other threads. They are emblems: a lighthouse says nothing about the job. `basics.image` is not used, as the brief asks.

The stitched years of a job that goes on are its first year and a dash. The card says "2021–now".

## What a visitor does

- **Rests the pointer on a picture.** After an eighth of a second it is stitched the way a person would: one colour at a time, out along the row with the first half of every cross and back with the second. The card opens below the cell, or above it where there is more room. For its first moments the card lets the pointer through, so sweeping along a row goes from cell to cell. After that it can be entered to follow a link or scroll.
- **Leaves early.** The picture stays half done with a loose end hanging from the last cross, and goes on from there next time.
- **Clicks** to keep the card open. Escape, or a click elsewhere, puts it away.
- **Taps**, on a phone or tablet. On a phone the card opens beneath the tapped row and the tapped cell stays where it was. A second tap closes it.
- **Uses the keyboard.** Tab goes through the cells and the links on their cards; the arrow keys go to the nearest cell in that direction.

The flowers in bare linen beside a short row can be stitched too. They say nothing, so they are hidden from screen readers and take no focus.

## How it is made

- **The stitched letters are not a font.** They are two small bitmap alphabets in `alphabet.js`, drawn for this design: capitals seven rows high for the name, numerals five rows high for the years. A name worked at double size has its diagonal steps filled in. The real name is ordinary text in the page's `h1`, and no other text is ever set in stitches. The capitals cover A to Z, digits, common accents and a few letters such as Æ, Ø, Ł and Þ.
- **A name the alphabet cannot spell**, or one too long for three lines, is printed on a cotton label sewn to the linen. If most skills begin with something other than a Latin letter, they are printed as a plain list.
- **Twenty-seven pictures**, in `motifs.js`, one letter to a cross. They were drawn for this design and follow no pattern book.
- **One unit.** Everything stitched is measured in crosses, and on ordinary screens a cross is a whole number of pixels. Paper is let out to a whole number of crosses, and the sheet to a whole number of border repeats, so the border always meets its corners.
- **Cheap to draw.** Each cell is one small canvas, drawn when it comes near the window. Stitching only adds a few ready-made stamps a frame on top of what is there, only one picture is worked at a time, and nothing runs when nothing is chosen. The border, dividers and linen are repeating SVG backgrounds.

With reduced motion the name is complete from the start and a chosen picture appears finished. Without scripts the name, the border and all cards are there, the cards as a list. Text that runs right to left turns the rows round and pins cards toward the left.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts there are, and their order. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` follows the script of the name, title and summary. |
| `colors.linen`, `colors.ink` | a hex colour | The cloth, and the text on it. |
| `colors.red`, `colors.indigo`, `colors.moss`, `colors.gold` | a hex colour | The four threads. Red is also the name and the pins, indigo the dates, links and focus ring. |

Fonts: Cardo and Cabin (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** six cells to a row. The tag hangs in the middle of the notes about the person, the alphabet is one line, and up to three books share the last row with the signed corner. Wider screens get larger crosses, up to 8 pixels.
- **Tablet (820px):** three larger cells to a row, the alphabet in two lines of thirteen, the needle under the name.
- **Phone (390px):** two cells of 170px to a row, a slimmer border, the alphabet in lines of seven, cards at full width in the page.

## Not done yet

- What a visitor has stitched is not remembered after the page is closed.
- On a phone eighteen capitals fit on a line only in finer crosses than the pictures use, so a long name there is worked smaller.
- A name on a sewn label has no needle beside it, and in most other scripts it uses the visitor's own fonts.
- The design's own words (headings, "How I work", the line on the tag) are English.
