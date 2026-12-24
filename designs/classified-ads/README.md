# Classified Ads

The small-ads page at the back of a local paper. Every job, project and skill has been cut to three lines, as people write when they pay by the word, and a visitor goes over the sheet with a red pen. Full brief: [024-classified-ads](../../briefs/024-classified-ads.md).

## What a visitor does

- **Rings ads in red pen.** Press the margin of an ad and a hand-made ring is round it. Ringed ads are copied to the yellow shortlist above the columns.
- **Sends the sheet on.** The address keeps the rings (`#ringed=7335,2739`). "Copy address with rings" copies it, and a colleague who opens it sees the same ads marked.
- **Opens an ad.** Press the text and the ad is swapped for its long version, up to 60 words, in the same box. Only its own column grows. Anything past 60 words is behind an "n more words" link.
- **Filters.** The category buttons and the word field dim every ad that does not match and leave it in its place. "Hide others" closes the sheet up round the ones that do.

## What it shows

| Part of the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Display ad | `basics.name`, `basics.label`, the first sentence of `basics.summary` (the newest job when there is no summary) | never |
| Situations Held | `work`: post, employer, years, the first highlight or the summary. A star marks a job that has not ended. | there are no jobs |
| Work Done | `projects`: name, years, the first sentence of the description | there are none |
| Skills Offered | `skills`: a box for each group, one line for each skill, six before it has to be opened | there are none |
| Tuition | `education` | there are no schools |
| Personal | the rest of `basics.summary`, `extras.why`, `how`, `sideProject`, `outside`, `interests`, `extras.next` | all are empty |
| Replies to, at the foot of every column | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Beside the page heading | `basics.location` | empty |

A box number with a pointing hand is a link to the job, project or school. The number is worked out from the ad's own words and not from its place in the list, so a shared address still points at the same ads after a new job is added. `basics.image` is not used: this page prints no photographs.

### How the copy is cut

The title becomes the opener, years are shortened, and the first sentence is trimmed to twelve words. If the text looks English, articles are dropped and a few words shortened ("and" to "&", "with" to "w."). The ad is then measured in its column and trimmed word by word until it takes three lines. Three dots mean there is more to read; the long version uses the résumé's own words, unaltered.

The columns are made up by arithmetic (`plan.js`) so that they come out as even as the order allows. Short ones are let out a little between the ads, and what is still left is filled with stars.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `work`, `projects`, `skills`, `education`, `personal` | Which categories are printed, and their order |
| `ringed` | `"first"`, `"none"`, or a list of names | Which ads are already ringed when somebody opens the page without rings in the address. A name is that of a job's employer, a project, a skill group or a school. |
| `ads` | an object of names and lines | Your own short copy, for example `{ "Fernbank Studio": "Six people, eleven parks, no umbrellas" }`. It is trimmed to three lines like any other copy, and stands in full at the start of the long version. Personal notices are named `about`, `why`, `how`, `outside`, `likes` and `next`. |
| `abbreviate` | `"auto"`, `true` or `false` | Whether English copy is clipped. `auto` looks at the text. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` fills the columns from the right when the résumé is mostly in a right-to-left script |
| `words` | an object | The page's own words, for changing or translating them. The names and defaults are at the top of `model.js`. |
| `colors.sheet`, `colors.ink`, `colors.rule`, `colors.dimmed`, `colors.pen`, `colors.highlighter` | a hex colour, `#rgb` or `#rrggbb` | Paper, type, hairlines, ads that are filtered out, the rings, the shortlist |

Fonts: Encode Sans Condensed and Chivo, with Noto Sans and its Arabic, Hebrew, Devanagari and Bengali companions for other scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** five columns, six or seven when there are more ads or a wider window. The sample résumé fits on one screen.
- **Tablet (820px):** three columns. The category buttons run across the whole sheet, and two rings or more get lines of their own in the shortlist.
- **Phone (390px):** one column at 15px. The category bars stick to the top as they pass, and the shortlist is a list.

With one or two jobs the sheet has three columns. If everything then fits in the first of them, the display ad stands beside it across the other two.

## Keyboard, motion and scripts

Each category is one stop. The up and down arrows go from ad to ad, Enter opens one, R rings it, and the left and right arrows reach its margin and its box number. A line at the foot of the window says so while an ad has the focus. Nothing on the page moves, so reduced motion changes nothing. Without scripts, or if they fail, every ad stands in its long version and the filters and the pen are left out.

## Choices worth knowing

- The brief asks for the name in "big condensed type" and for Chivo in the display ad. Chivo has no condensed width, so the name is set in Encode Sans Condensed at its heaviest and the rest of the display ad in Chivo.
- The category bars stand inside the columns, as on a real small-ads page, and a category that runs on into the next column gets a "cont." bar.
- One ad is ringed when the page is first opened, to show what the margin is for. Set `ringed` to `"none"` for a clean sheet.
- The margin is 44 pixels wide on touch screens and reaches out over the column rule.
- The "Replies to" notice is the same in every column. Only the last is read out and reached with the keyboard.

## Not done yet

- A long name takes up to three lines on a phone, and beside a single column. The brief says two.
- Chinese, Japanese and Korean use the sans-serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- Month names in long versions are in English only.
