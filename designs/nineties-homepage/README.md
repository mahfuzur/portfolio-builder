# Nineties Homepage

Somebody's first home page: a tiled night sky, a yellow welcome, a rainbow bar for a rule, and one grey table with grooved edges that holds everything else. It is meant sincerely. Full brief: [069-nineties-homepage](../../briefs/069-nineties-homepage.md).

## What a visitor does

- **Presses the grey buttons.** Each opens its page inside the content cell, and the button stays pushed in. Jobs and projects are links to small pages of their own, with "Back", "Previous" and "Next". Links turn purple once they have been followed. Every page has an address (`#work`, `#made-3`), and the browser's Back button returns to the same place in the list.
- **Reads the counter.** It counts this visitor's own visits, one for each new tab, and says so: "You have been here 3 times." The number is kept in their browser and sent nowhere.
- **Signs the guestbook.** A short form writes an email to the person, which the visitor then sends from their own email program. Their entry also appears in the guestbook, marked as visible only to them, until they take it away.
- **Stops the blinking,** if they like, with a link in the last row. The choice is remembered.

## What it shows

| Button | Comes from | Left out when |
| :--- | :--- | :--- |
| The welcome, on every page | `basics.name`; the first sentence of `basics.summary`, or `basics.label`, or the current job; the updated line | the sentence and the updated line: there is nothing to say |
| Home | `basics.label`, `location`, the rest of `summary`, `extras.why`, `how`, `outside`, `next`, `interests` | never. With none of these it lists the other pages |
| "What's new", on Home | the four newest dated jobs and projects | nothing has a date |
| My Work | `work`. Past fifteen jobs the list is cut into Recent and Older | there are no jobs |
| Things I Made | `projects`, then `extras.sideProject` marked "On the side", ten to a page | there are none |
| What I Know | `skills` | there are none |
| School | `education`. A ribbon stands beside a course whose own text mentions a distinction or honours | there is none |
| Mail Me | `basics.email`, `url`, `profiles`, and the guestbook | there is no link and no entry |

"Mail Me" is called "Find Me" when there is no email address, and "My Guestbook" when there are no links at all. Without an email address the guestbook can be read but not signed. `basics.image` is not used.

**The updated line** is the date in the `updated` setting. Without one it says "Last updated with news from" and the newest date in the résumé: a job counts from its start, a project from its end. The same item carries the NEW! label.

**"Around the same time"** on a small page links jobs and projects whose years overlap.

## The guestbook entries are samples

The three entries in `design.json` are invented, and the page marks each one "sample entry". Replace them with entries people really sent you, or set `guestbook` to `[]`.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `pages` | any of `home`, `work`, `made`, `know`, `school`, `mail` | Which buttons there are. Their order is fixed, and Home is always there. |
| `emptyPages` | `"hide"` or `"coming-soon"` | What happens to a page with nothing in it: no button, or a construction sign and "Coming soon". |
| `updated` | a date: `2024`, `2024-06` or `2024-06-14` | The date in "This page was last updated on". |
| `construction` | `true` or `false` | The sign under the buttons. |
| `badges` | `true` or `false` | The three small badges in the last row. |
| `guestbook` | a list of `{ "name", "from", "date", "text", "sample" }` | The published entries. Only `text` is needed. |
| `colors.night`, `heading`, `cell`, `text`, `link`, `visited` | a hex colour, `#rgb` or `#rrggbb` | The sky, the welcome, the table and buttons, the text and the links. The bevels follow `cell`; keep it light. |
| `words` | an object, for example `{ "welcome": "Hello from", "work": "Jobs" }` | Replaces the site's own words. The names are in `WORDS` in `model.js`. |

Fonts, all under the SIL Open Font License or Apache License and served from your own site: Tinos, Comic Neue, Courier Prime. Comic Neue has Western European letters only, so a title with any other letter is set whole in Nunito, or in Rubik for Arabic and Hebrew. Noto Naskh Arabic carries Arabic text. Chinese, Japanese and Korean use the visitor's own device.

## Widths

- **Desktop (1280px):** a 960px table, the buttons in a narrow left cell with the sign under them, "What's new" beside the text and the smaller parts of Home two by two.
- **Tablet (820px):** taller buttons, "What's new" across the page, and every link at least 44px high.
- **Phone (390px):** two rows of buttons above the content cell; the sign and the counter come after it.

For right-to-left résumés the table is mirrored and the buttons stand on the right.

## Motion, and doing without

The page paints itself in bands from the top. After that NEW! blinks once a second, the digger swaps between two frames, and a few stars change brightness. With reduced motion none of this happens. With scripting off, every page stands in one long cell and the buttons are links to its parts. If the scripts fail to load, the buttons still open pages.

All pictures are pixel maps in `art.jsx`; the star tile is in `Stars.jsx`.

## Not done yet

- The button cell is 168px wide on a desktop, not 160px, to give "Things I Made" room beside its bevels.
- A résumé has no field for a distinction, so the ribbon depends on English words such as "honours" or "with distinction" in the course.
- Months and the site's own words are in English unless `words` replaces them; month names cannot be replaced.
- Looked at only in Chrome.
