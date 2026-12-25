# Victorian Ornament

A title page of the kind a proud printer set in the 1880s, and below it a column of plates to open by hand. Click a plate and its border grows: stems leave the four corners, curl, put out leaves and meet along the edges, while the frame lengthens to hold the text. Full brief: [046-victorian-ornament](../../briefs/046-victorian-ornament.md).

## What it shows

| In the book | Comes from | Left out when |
| :--- | :--- | :--- |
| Title page: a medallion with initials or a portrait, the name as the largest line, one sentence, the trade, the place | `basics.name`, `basics.image`, the first sentence of `basics.summary` (or of `extras.why`), `basics.label`, `basics.location` | each line when it is empty; the sentence also when it is longer than 170 characters |
| "To the Reader" | `basics.summary`, `extras.why` | both are empty |
| "Of Employments": entries led by a pointing hand, years in the margin | `work` | there are no jobs |
| "Works and Undertakings": oval medallions, two abreast; the ninth and later are entries | `projects` | there are no projects |
| "Accomplishments": a playbill, one display face after another | `skills` | there are no skills |
| "Instruction": centred lines with a rule between them | `education` | there is none |
| "Sundry Particulars": method, leisure, what is next, a private undertaking | `extras.how`, `extras.outside` and `interests`, `extras.next`, `extras.sideProject` | all are empty |
| Colophon: "Enquiries may be addressed to" | `basics.email`, `basics.url`, `basics.profiles` | the enquiries, when all are empty; the closing tailpiece stays |

A plate with nothing to hold is not printed and the rest are renumbered. The line that opens a plate ("Here are three employments…") only counts what the résumé holds.

## Opening plates

- Click a title band, or press Enter or Space on it. Any number of plates can stand open. A second click closes one, and so does "Close this plate" at its foot.
- "Open them all" on the title page opens every plate; it then reads "Close them all".
- Each plate has its own address, such as `#plate-of-employments`, and opens when that address is followed.

## The ornament

Everything is drawn in code as SVG line, with hatching for shade. A plate's title decides its leaves, flowers, scrolls, hatching and rule, so no two plates are alike. The same title always gives the same border. Medallions are drawn from the project's name, and the title page from the person's.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `reader`, `work`, `projects`, `skills`, `education`, `sundry`, `contact` | Which parts are printed. The order of the book does not follow this list. |
| `open` | a list of the same names, without `contact` | Plates that already stand open when the page loads. |
| `ornament` | any text | Mixed into every drawing. Change it to be given a new set of borders. |
| `colors.paper`, `colors.ink`, `colors.shade` | a hex colour, `#rgb` or `#rrggbb` | The page, the line, and the tint in the leaves. |
| `colors.oxblood`, `colors.green`, `colors.gilt` | a hex colour | The name and initials; the ornamented lines and the focus ring; the flower centres and small marks. |

## Widths

- **Desktop (1280px):** one column of 680px. The title page is spread over the height of the first screen. Borders are 60px wide.
- **Tablet (820px):** the same column and borders. The title is stacked, one word to a line at a larger size, to fill the tall page, and the lists are set larger.
- **Phone (390px):** the title is stacked and the trade takes a line per word. Borders slim to one rule with four corner pieces, bands are 64px high, initials span three lines (four in "To the Reader"), the years sit beside the hand, and medallions stand one below another.

Without scripts every plate is printed open inside a plain double rule. With reduced motion, borders appear complete at once.

## Fonts

Old Standard TT, Abril Fatface, Ewert, Playfair Display SC, Imbue, and the Noto faces for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- A project name too long for its oval is set below it, and the project's initials take its place.
- The first letter becomes a decorated initial only in scripts whose letters stand apart. Arabic, Devanagari and Bengali text starts plainly.

## Not done yet

Where this departs from the brief:

- Old Standard has no condensed weight, so long names, the title words and some playbill lines use **Imbue**, an open condensed face with the same contrast of thick and thin.
- The brief lists five plates and a colophon but asks for six bands. The sixth plate here is "Sundry Particulars", which holds the parts of the résumé that had no place. The colophon is not a band: it is always in view, so nobody has to open anything to find an address.
- The brief sets medallions two abreast. On a phone the ovals would be too small to read, so they are one abreast there.

Still open:

- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The book's own words ("Of Employments", "at", the opening lines) are in English only.
