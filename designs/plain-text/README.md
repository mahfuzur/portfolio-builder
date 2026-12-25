# Plain Text

A name, one sentence, and a list of notes in a single serif column on warm white. Choose a title and it travels to the top of the column, where the same words become the heading of the note. There is nothing else: no rule, box, icon, picture or colour. Full brief: [087-plain-text](../../briefs/087-plain-text.md).

## What a visitor does

- **Opens a note.** The title rises from its row and grows heavier on the way, the other rows thin out, and the text arrives beneath it. It takes 350 milliseconds.
- **Reads on.** The title of the next note stands at the foot of the page and makes the same journey.
- **Goes back**, with "Notes" or the browser's own button, and sees the same movement in reverse. The list is where it was left. Notes that have been read are a shade lighter until the browser tab is closed.
- **Shares a note.** Each one has its own address, for example `#saltmarsh-boardwalk`.

## What it shows

| Note | Comes from | Absent when |
| :--- | :--- | :--- |
| The name, one sentence, a line of links | `basics.name`; the first sentence of `basics.summary`, or `label` and `location` without one; `email`, `url`, `profiles` | the sentence and the links: when empty |
| Why I do this work | `extras.why`, then `basics.summary`, signed with name, `label` and `location`. Without `extras.why` it is called "What I do" | both are empty |
| How I work | `extras.how` | empty |
| Worked: one for each job | `work`: "role at place" and the years as title, then `summary`, `highlights` and `url` | there are no jobs |
| Made: one for each project | `projects`: `description`, `highlights`, years, `keywords`, `url`; then `extras.sideProject` | there are none |
| What I know how to do | `skills`, a paragraph to each area | there are none |
| Where I studied | `education` | there is none |
| Away from work | `extras.outside`, or `interests` | both are empty |
| What I would like to do next | `extras.next` | empty |
| Write to me | `email`, `location`, `url`, `profiles`. Without an email it is called "Where to find me" | there is no link at all |

Highlights are joined into running text. A job ends with a sentence made from its own dates, such as "I was at Tidewater Parks Trust from September 2016 to February 2021", and names the jobs before and after it when the dates show that one followed the other. A project with a name and nothing more stays in the list in plain weight and does not open. The small labels are left out when there is only one group. `basics.image` is not used.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `how`, `experience`, `projects`, `skills`, `education`, `outside`, `next`, `contact` | Which notes there are. Their order is fixed. `contact` includes the line of links under the name. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page and its text |
| `colors.quiet` | a hex colour | Dates |
| `colors.tint` | a hex colour | The row under the pointer |
| `colors.read` | a hex colour | Notes already read, and the small labels |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` aligns the column right when the résumé is mostly in a right-to-left script |
| `language` | a language code such as `"en"` or `"de"` | The page's language, and the names of months |
| `words` | for example `{ "why": "Warum ich das mache" }` | Replaces any of the page's own words and sentences. All of them are in `words.js`; keep the parts in braces. |

Font: Literata, roman and italic, with Noto Naskh Arabic and Noto Serif Hebrew, Devanagari and Bengali for letters it lacks. All are under the SIL Open Font License, loaded at build time and served from your own site.

## At three widths

- **Desktop (1280px):** a column of 34em with prose at about 62 characters, 19px text, 42px from row to row.
- **Tablet (820px):** the same column and measure in the middle of the page, with rows 48px apart and links 44px high.
- **Phone (390px):** 18px text and 20px margins, rows 48px apart. Long titles wrap, and travel as a block.

## Without motion or scripts

With reduced motion the note replaces the list at once. Without scripts every title is still a link that shows its note, and "Notes" still leads back.

## Files

`notes.js` rewrites the résumé as notes, `words.js` holds the page's own words, `travel.js` moves a title, `index.jsx` puts them together.

## Not done yet

- The brief asks for each note to be a real page. A design here has one page, so a note's address is the part after `#`, and all notes are in that one page.
- Dates in the brief's quiet grey have a contrast of about 3.4 to 1. Jobs and projects say the same dates again in full ink inside the note, and the grey darkens for visitors who ask for more contrast. Set `colors.quiet` to `#6f6c65` for a darker grey throughout.
- Chinese, Japanese and Korean use a serif from the visitor's own computer. The open web fonts for these scripts come in a hundred or more files each.
- In scripts such as Arabic the heavier heading can break a line in another place than the row did. The words then travel one by one instead of as a block.
