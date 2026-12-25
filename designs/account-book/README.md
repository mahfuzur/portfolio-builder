# Account Book

A cloth-bound ledger lying open at a page of feint blue rules. A pasted label names the person, a memorandum says who they are, and below it ruled columns each carry one large figure: years in work, places worked, things made, skills in stock, years of study. Each figure is the sum of the lines beneath it, and a column opens to show them. Full brief: [038-account-book](../../briefs/038-account-book.md).

## What it shows

| Part of the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Label | `basics.name`, `basics.label`, `basics.location`, and the first sentence of `basics.summary`. With no summary and no label, the newest post | the name is always there |
| Memorandum | the rest of `basics.summary`, `extras.why` | both are empty |
| Years | `work`, oldest first, with `education` brought forward at the head | there are no jobs |
| Places | the employers in `work`, each entered once | there are fewer than two employers |
| Works | `projects`, oldest first, then `extras.sideProject` | both are empty |
| Stock | `skills`: each keyword is a line, its group is the shelf | there are no skills |
| Study | `education` | it is empty |
| Method, Out of hours, On order | `extras.how`, `extras.outside` (or `interests`), `extras.next` | each when empty |
| Remit to | `basics.email`, `basics.url`, `basics.profiles` | there is no address or link |

`basics.image` is not used.

## Working the book

- Click a heading, a figure or a closed column to open it. The first one opens by itself and adds up its lines one at a time.
- Move the pointer down the lines, or tap one, and the figure rolls to the balance at that line. When the heading has scrolled away the figure follows on a strip at the top.
- Click a line for its full account: the text, the points, how its amount was reckoned, and its link.
- A column with more than twelve lines carries its subtotal over to a second leaf.
- Keyboard: Tab to a heading, Enter to open, arrow keys, Home and End along the lines, Enter for the full account, Escape to close the column.
- With reduced motion the figures change without rolling and all lines appear together. With scripts off, and in print, every column is open with all its lines.

## How the figures are reckoned

- Months are counted when every date in a column has a month, the first and last included. If any date is only a year, the whole column is kept in whole years.
- Time shared by two jobs is counted once, at the earlier one. The later line shows its full length ruled through and the amount that was added.
- Gaps are not counted. A line without a start date is entered with no amount. Study brought forward is shown but not added to the years in work.
- A total of years needs two dated entries. With fewer, the heading says it in words ("one post, since 2019") and nothing rolls.
- Places, Works and Stock count their lines, so each adds one. The time beside it is shown where the dates give it, and is not part of the sum.
- A résumé does not say how long a skill has been used. "Used" is reckoned from the first dated job or project whose own words name the skill, and left empty when none does. Use the `since` setting to give the years yourself.
- The book is made up to the current month. The entry still running shows last month ruled through.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `columns` | any of `years`, `places`, `works`, `stock`, `study` | Which columns are ruled, and their order. |
| `opens` | the name of a column, or `"none"` | The column that opens by itself. |
| `since` | `{ "Skill": "2015" }` | The year a skill came into use, in place of the one worked out. |
| `numerals` | a language tag such as `"ar-EG"`, or `""` | The numerals to write in. Left empty, they follow `basics.location.countryCode` when the name is not in Latin letters. |
| `colors.page`, `colors.feint`, `colors.rule`, `colors.ink`, `colors.cloth`, `colors.ochre` | a hex colour, `#rgb` or `#rrggbb` | The paper, the blue rules, the red rules, the ink, the cover, and the label edge with the ribbon. |

## Widths

- **Desktop (1280px):** columns side by side. The open one takes about four fifths of the page and the others narrow to heading and figure. Lines have a remarks field.
- **Tablet (820px):** the headings stay in one band across the page and the open column takes the full width under it, remarks below each name.
- **Phone (390px):** headings two across, and an open column directly below its own row with date, particulars and amount. The remarks are in the full account.

For Arabic and Hebrew the gutter, the columns and the amounts change sides.

## Fonts

Alegreya, Alegreya SC and Pinyon Script, with Noto Naskh Arabic and Noto Serif Hebrew for those scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The brief gives Works people or months as its amount. The résumé format has no field for people, so only time is shown.
- Names that are not in Latin letters are set in upright text on the label, because Pinyon Script has no other scripts.
- Scripts other than Latin, Greek, Cyrillic, Arabic and Hebrew use the serif face on the visitor's own device.
- The book's own words (headings, months, notes) are in English whatever the résumé's language.
