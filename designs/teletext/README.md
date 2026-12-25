# Teletext

A page service in the manner of the text once carried between television pictures, and all of it is about one person. One black frame of forty columns by twenty-four rows, eight colours, letters made of dots and pictures made of blocks. Nothing scrolls: every part of the résumé has a three-digit number, and the visitor keys it in. Full brief: [083-teletext](../../briefs/083-teletext.md).

## What a visitor does

| | Keyboard | Touch |
| :--- | :--- | :--- |
| Open a page | Key its three digits. They show at the top left; after the third the counter runs through nearby numbers for a third of a second and catches the page | The same, on the keypad under the frame. Its keys say which section their hundred is |
| Take a shortcut | `R` `G` `Y` `C`, for the four coloured prompts | The four coloured keys under the prompts |
| Turn a sub-page | `←` `→`. Longer pages also turn by themselves every ten seconds; a green bar shows how long is left | The arrow keys on the pad |
| Stop it turning | `H`. Turning by hand holds the page too | Hold |
| Correct a number | `Backspace`, `Escape` | Wait six seconds |

Every number and prompt in the frame is also a link, for a mouse or the Tab key. Each page has an address (`#203`), so the browser's Back button works and a page can be sent to someone.

## What it shows

| Page | Comes from | No number when |
| :--- | :--- | :--- |
| 100, the front page | `basics.name`, `label` (or the current job), the first sentence of `summary` (or of `extras.why` or `how`), and the index | always there |
| 110 About | `basics.summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty |
| 200 Experience, 201 onward | `work`, one page for each job | there are no jobs |
| 300 Projects, 301 onward | `projects`, then `extras.sideProject` | both are empty |
| 400 Skills | `skills`, in two columns | there are none |
| 500 Education | `education`, as a table | there is none |
| 600 Contact, and the cyan prompt | `basics.email`, `url`, `profiles`, `location` | there is no email, website or profile |

The name is set in double-height letters, and a short one, up to 19 letters, in double width as well. A number nobody has shows "Page not found" and the way back. A section has room for 99 item pages; anything past that stays in its list without a number. `basics.image` is not used: the grid cannot show a photo.

## The pictures

They are drawn in code from cells of two blocks by three, with at most two colours in a cell, and are generic: houses, a bridge, a crane, trees, peaks, a patchwork. The words of a page seed its picture, so it is always the same one. Three use the résumé itself: on page 200 each building is a job, oldest first and as tall as the job was long (up to thirteen); on page 400 each column of lamps is a skill, coloured by group; and the town on page 100 grows with the number of jobs and projects. A page with little text gives the spare rows to its picture.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `service` | text, up to 9 letters | The name of the service in the top row. `BEAMLEAF` is made up. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sections exist. Their numbers and order are fixed. |
| `turnEvery` | seconds, 5 or more; `0` for never | How long a sub-page stays before the next one. |
| `headings` | `"blue"` or `"magenta"` for each section | The colour behind the section's pictures. |

The eight colours are the design and cannot be changed.

## Typeface

The brief asks for Bedstead, which `next/font/google` does not offer. The pixel faces it does offer are drawn after other machines, so the design carries its own character generator (`chargen.js`): dots, five by nine, drawn for this design, with the corners of diagonals rounded by half dots. The browser turns them into a font when the page opens, so the text can still be selected, searched and read aloud. It covers Western and Central European letters. Everything else, and every page when scripts are off, is set in Noto Sans Mono (SIL Open Font License), loaded with `next/font/google`.

## Widths

- **Desktop (1280px):** the frame alone, close to four by three, with the coloured prompts as links.
- **Tablet (820px):** the frame fills the width; below it the digits stand together and the other keys apart.
- **Phone (390px):** taller, narrower letters so that all forty columns fit, and the keypad below.
- A phone or tablet on its side gets the keypad beside the frame.

## Movement

All of it is in steps. A page is painted over the last one in three blocks of eight rows; the front page builds itself from the header down. With reduced motion pages change at once, the counter does not hunt and sub-pages turn only by hand. With scripts off, every page is set out in number order.

## Not done yet

- Bedstead itself: see Typeface above. The dot letters have been looked at in Chrome only.
- Scripts that neither typeface has, such as Chinese or Arabic, use a font of the visitor's own computer. They keep to the grid's rows and margins, but Arabic and Indian scripts do not keep to its columns.
- For right-to-left scripts the text and the titles are set from the right. The index numbers, headings and prompts, which are in English, stay on the left.
- On a phone screen shorter than about 800px the rows, and so the links inside the frame, are lower than 44px. The keypad stays at 44px and reaches every page, but links that leave the site, such as the email address, are only in the frame.
