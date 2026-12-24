# Type Specimen

A foundry's specimen sheet, showing a person instead of a typeface. The name runs across the top as large as the sheet allows, and everything else steps down from it in the sizes a specimen shows. Rest the pointer on a line and it is struck again in red, pressed into the paper, while a note in the margin says what the line stands for. Full brief: [018-type-specimen](../../briefs/018-type-specimen.md).

## What it shows

| On the sheet | Comes from | Its note | Left out when |
| :--- | :--- | :--- | :--- |
| The name, in Fraunces Black | `basics.name` | `basics.label` and `basics.location`, or the newest job | never |
| The sentence, 48 point | the first sentence of `basics.summary`, or `basics.label` | `extras.why`, or the place | both are empty |
| Waterfall | `work`: one line per job, newest largest, labelled with employer and years | time spent there and the job's summary | there are no jobs |
| Display: a word at 72 point | the first of `interests`, with the others after it; without interests, the first sentence of `extras.outside` at 36 | `extras.outside` | both are empty |
| Display: a name | `extras.sideProject` | its description | empty |
| Display: a phrase at 36 point | the first sentence of `extras.how` | the rest of it | empty |
| Text sizes: 14 point | the rest of `basics.summary` | how many jobs, projects and schools are on the sheet, and the earliest year | the summary is one sentence |
| Text sizes: 22 point | `extras.next` | | empty |
| Text sizes: 8 point | the `highlights` of every job | how many there are | there are none |
| Paragraphs | `projects`, each in another weight or italic; after six, a two-column list | years, highlights and keywords | there are no projects |
| Character set | `skills`: a ruled grid, one row per family | which of its words are printed elsewhere on the sheet, and where | there are no skills |
| Also available | `education`, in small capitals | years | there is none |
| Enquiries to | `basics.email`, `basics.url`, `basics.profiles` | | all are empty |

`basics.image` is not used: the sheet prints no photographs.

Every size label is true: it gives the size, in CSS points, at which the line beside it is set, at that width. Jobs step down in equal ratios from 96 point to 18, so three jobs and twelve end at the same floor. A long line steps down until it fits on two lines (three on a phone) and no older job is set larger than a newer one. From the thirteenth job on they run on as a paragraph at 12 point.

On a touch screen, and in any window narrower than 1100 pixels, the notes are printed under their samples. A tap applies the red where there is no pointer. The sizes are worked out during the build from the widths of the letters (`type.js`), so the sheet needs no script to look right.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `outside`, `sideProject`, `how`, `next`, `projects`, `skills`, `education`, `contact` | Which parts are printed. Remove one to leave it out. The order of the sheet does not follow this list. `about` is the sentence and the 14 point paragraph. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The sheet and the type. |
| `colors.red` | a hex colour | The second colour: an inked sample, the size of the name, and the focus ring. |
| `colors.grey` | a hex colour | Hairlines. Labels and notes use it mixed with the ink. |
| `colors.bite` | a hex colour | The shadow around pressed type. |

## Fonts

Fraunces and Commissioner. For scripts Fraunces lacks: Noto Serif (Cyrillic and Greek), Noto Naskh Arabic, and the Noto Serif for Armenian, Bengali, Devanagari, Ethiopic, Georgian, Gujarati, Gurmukhi, Hebrew, Kannada, Malayalam, Tamil, Telugu and Thai. All are under the SIL Open Font License, loaded at build time and served from your own site. The labels name the family when it is not Fraunces. A right-to-left name turns the whole sheet round.

## Choices worth knowing

- The brief gives the blue-grey to the size labels too. On this paper it is too pale for small text (about 2.4 to 1), so words take it mixed with the ink and only hairlines take it pure.
- The notes for the name and the sentence hang below them, at the top of the margin, because those two lines run the full width.
- With one job the waterfall is a single line at 96 point.
- On a phone the smallest type is 10 point and on a tablet 9. The labels say so.

## Not done yet

- The brief asks for a sheet about a screen and a half tall. With the sample résumé it is a little over two screens on a desktop, because the sizes are real points.
- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build. The labels say "Device serif".
- The sheet's own words (the headings, "About five years at") are in English only.
