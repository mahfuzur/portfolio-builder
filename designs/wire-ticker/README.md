# Wire Ticker

A roll of teleprinter paper hangs from a slot in a dark machine, and all the news on it is about one person. The newest dispatch is still arriving, a letter at a time; scrolling down the roll goes back through the years to a serrated tear. Full brief: [025-wire-ticker](../../briefs/025-wire-ticker.md).

## What it shows

| On the roll | Rank | Comes from | Hidden when |
| :--- | :--- | :--- | :--- |
| Service message, always at the head | | `basics.name`, `label`, `location`, the first sentence of `summary` | never: the name is always there |
| All points, at the head and above the tear | | `basics.email`, `url`, `profiles` | all are empty |
| Joins ... | BULLETIN | each job, on its start date: post, summary, and the highlights if the job is current | there are no jobs |
| Leaves ... | routine | each job with an end date, on that date: how long it lasted, and its highlights | the job has no end date |
| A project | URGENT | `projects`, on the end date (or the start date); the last highlight is its last sentence | there are no projects |
| A school | routine, in faded ink | `education`, on the start date | there is none |
| Profile | routine | the rest of `summary`, `extras.why` | both are empty |
| Advance: what comes next | routine | `extras.next` | it is empty |
| Skills roundup | routine | `skills`, in runs divided by slashes | there are none |
| Undated items | routine | jobs, projects and schools without dates, together (one alone gets its own dispatch) | everything is dated |
| Note to editors | routine | `extras.how`, `extras.outside` (or `interests`), `extras.sideProject` | all are empty |

One dispatch can be a **FLASH**: the moment you count as your biggest. You pick it with the `flash` setting. Without a pick there is none.

- **Order.** The latest news comes first, then the standing copy (profile, advance, skills), then everything dated, newest first, then what has no date.
- **Datelines.** Name of the employer, project or school, then the month or the years, as far as the résumé gives them. Standing copy is datelined from `basics.location`.
- **Numbers.** `NR 001` is the last dispatch on the roll; the numbers rise towards the slot.
- **Adds.** A dispatch holds sixty words. Longer copy goes on as "1st add", "2nd add", cut between sentences.
- **Quotes.** Copy written in the first person is printed in quotation marks, word for word.
- **Short slugs.** A name of more than three words is cut to its first two in the slug. The dateline has it in full.
- **Folds.** After the first twenty dispatches, the older ones show their slug and dateline and open on request.

`basics.image` is not used: a wire carries no photo.

## What moves

The lamp blinks twice, the machine idles for a second, then the head prints the latest dispatch at thirty letters a second. It pauses at each line end while the paper below steps down one line. Slugs further down are printed as they are reached.

- **Hold** stops the head where it is. Pressing it again lets it go on.
- A click or tap on the latest dispatch prints the rest at once. By keyboard, a "Print the rest now" button appears there on Tab.
- While that dispatch is off screen the head waits, so the paper never moves under someone reading further down.
- With reduced motion everything is already printed, and Hold is gone. Without scripts the whole roll is there, unfolded.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `flash` | the name of a job, a project or a school, as written in the résumé | Ranks that dispatch FLASH. A name that is not found does nothing, so the one supplied for the sample vanishes with it. |
| `places` | `{ "Name of employer, project or school": "Town" }` | Adds a place to those datelines. The résumé has no field for it. |
| `sections` | any of `profile`, `next`, `skills`, `work`, `projects`, `education`, `notes`, `contact` | Which dispatches are sent. The order of the roll does not follow this list. |
| `pace` | a number from 8 to 120 | Letters a second. |
| `unfolded` | a number from 1 | How many dispatches stand open before the older ones fold. |
| `words` | any of the entries in `words.js` | Changes or translates the wire's own words, for example `{ "joins": "Starts at {title}" }`. |
| `colors.machine`, `colors.paper`, `colors.ink`, `colors.faded`, `colors.bulletin`, `colors.shadow` | a hex colour, `#rgb` or `#rrggbb` | The surround, the paper, the two inks, the priority words, the shade of the paper. |

## Widths

- **Desktop (1280px):** 72 letters to the line, years in the left margin, dark machine either side.
- **Tablet (820px):** the same 72 letters at a slightly smaller size, so the paper all but fills the screen. Links and buttons are 44px high.
- **Phone (390px):** 40 letters to the line at any phone width, the slot bar 44px high, the years turned on their side in the margin, and the addresses under their labels.

## Fonts

Anonymous Pro and Overpass Mono, with Noto Sans Mono for further Latin, Greek and Cyrillic letters, Cousine for Hebrew and Noto Sans Arabic for Arabic. All are open-licensed, loaded at build time and served from your own site.

## How the print is made

The text is never cut into letters. Every letter stands in a cell of the same size, so `ink.js` makes one tile of paper-coloured cells that thins the ink letter by letter, and `printer.js` measures the wrapped lines and uncovers them a cell at a time.

## Not done yet

- **Places.** The brief gives every dispatch a place. A résumé does not say where a job or project was, so those datelines carry its name instead, unless `places` is filled in.
- **Time codes.** The brief has a time code on each dispatch. A résumé has no times, so each carries a running number.
- **Right-to-left typeface.** The brief names Noto Sans Mono, which has no Hebrew or Arabic. Cousine and Noto Sans Arabic stand in; the Arabic face is not monospaced.
- **Faded ink** is mixed darker than the brief's `#7a7263` wherever it prints text, because that colour is hard to read on the paper.
- Chinese, Japanese, Korean and other scripts use the visitor's own system font, because their web fonts would add hundreds of files to every build.
- The wire's own words are English until `words` changes them. A right-to-left roll leaves out the English sentences but keeps the ranks and labels. Month names are English.
