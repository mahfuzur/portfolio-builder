# Till Receipt

A strip of thermal paper rises out of a printer at the foot of the screen, and the strip is the whole site. Jobs and projects are items, how long they took is the right column, and the sums are done in years. Full brief: [032-till-receipt](../../briefs/032-till-receipt.md).

## What it shows

The key marked **Reprint** switches between two receipts.

**Itemised**, from head to tear:

| On the paper | Comes from | Hidden when |
| :--- | :--- | :--- |
| The name, double height | `basics.name` | never |
| Centred lines under it | `basics.label`, the first sentence of `basics.summary`, `basics.location` | each when it is empty |
| Brought forward | `education`, with the year each one ended | there is none |
| Message from staff | the rest of `summary`, `extras.why` | both are empty |
| Experience | `work`: post and length, employer and years, summary, highlights, link | there are no jobs |
| Projects | `projects`: name and length, description, highlights in faded ink, years and keywords, link | there are none |
| Own brand | `extras.sideProject` | it has no name |
| Total | the time work and projects cover | a job or a project has no start date |
| Paid with | `skills` | there are none |
| How it is made, After hours, On order | `extras.how`; `extras.outside` or `interests`; `extras.next` | each when it is empty |
| Enquiries | `basics.email`, `url`, `profiles` | all are empty |
| Barcode | `basics.name` | the name has too few Latin letters to encode |

**Summary** is one line for each section (Now, Before that, Made, Learned, Good at, Next) and the first two ways to get in touch. With the sample résumé it fits on one screen.

`basics.image` is not used: a receipt carries no photo.

### How the time is worked out

- With months in the résumé, both the first and the last month count: June 2020 to June 2021 is `1Y 1M`. With bare years they are subtracted: 2019 to 2021 is `2Y`, and 2020 to 2020 is `<1Y`.
- A job with no end date runs to the day the page is read. With scripts off it runs to the day the page was built.
- A subtotal is the plain sum of its lines. Before the total, `Less overlap` takes off the time that two lines share, so the total is calendar time and nothing is counted twice.
- An item without a start date has a blank right column. Its section then has no subtotal and the receipt has no total.

### The barcode

It is a real Code 128 (set B, with its check character) and holds the name as printed beneath it. A name longer than 24 characters is shortened there: the middle names go first, then the first name becomes an initial.

## What moves

- **Opening:** the paper comes out in six quick feeds and the cutter ticks.
- **Scrolling:** the paper advances 22px at a time, a step and a stop, and the print head crosses the slot. After a long jump only the last few lines are fed.
- **Reprint:** the paper is cut at the slot, the printed length leaves by the top, and the other receipt feeds out from its head.
- **End of the roll:** a pink stripe shows along the margin and the lamp on the printer turns pink.

With reduced motion the paper is an ordinary page that scrolls smoothly, and Reprint swaps the receipts at once. With scripts off the full itemised receipt is there and the key is gone.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `receipt` | `"itemised"` or `"summary"` | Which receipt is printed first. |
| `sections` | any of `education`, `message`, `work`, `projects`, `side`, `skills`, `how`, `outside`, `next`, `contact` | Which sections are printed. The order on the paper does not follow this list. |
| `words` | any of the entries in `words.js` | Changes or translates the words the till prints by itself, for example `{ "side": "Also in stock", "y": "J" }`. |
| `colors.counter`, `colors.paper`, `colors.ink`, `colors.faded`, `colors.stripe`, `colors.housing` | a hex colour, `#rgb` or `#rrggbb` | The counter, the paper, the two inks, the end-of-roll stripe, the printer. |

Fonts: Share Tech Mono, Libre Barcode 128 and Noto Sans Mono (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

Every width keeps the 32-character line and the 22px feed.

- **Desktop (1280px):** paper 340px wide, 17px type, a printer 600px wide standing on the counter.
- **Tablet (820px):** paper 420px wide with 20px type, a larger printer and key, and links 44px high.
- **Phone (390px):** the paper fills the width less 24px, 15px type, and the printer is a 40px bar.

## Choices where the brief left room

- The opening six feeds bring up the first screenful, not only the header, so the page opens on something to read.
- On phones the key stands a few pixels proud of the 40px bar, to be 44px high for a finger.
- Text in faded ink is mixed a little darker than the faded colour, so that it can be read; dividers use the colour itself.
- The Summary leaves out the label and the place, and on a short screen the barcode, to stay on one screen.

## Right to left

When most of the name, label and summary is in a right-to-left script the columns mirror, with the time on the left. The till's own words stay English until `words` translates them.

## Not done yet

- Noto Sans Mono covers Greek, Cyrillic and Vietnamese. Other scripts, such as Chinese, Hebrew or Arabic, are printed in the reader's own system font, which may not keep to the 32-character grid.
