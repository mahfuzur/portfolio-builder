# Red Rule Weekly

An issue of a weekly review, and the issue is about one person. One narrow column, a short thick red rule over every piece, and headlines that each claim something. Read only the numbered list at the top and you have the argument. Full brief: [013-red-rule-weekly](../../briefs/013-red-rule-weekly.md).

## What a visitor does

They scroll. The first rule arrives alone on an empty page, then the words. Each later piece fades in as its rule comes up the window: rule, headline, text.

The contents list keeps their place. The headline of the piece being read is red in it. Once the list has scrolled away, a small red numbered tab stays at the top edge and opens the same list. Back at the top, the red headline is the furthest piece they reached.

## What it shows

| Piece | Comes from | Left out when |
| :--- | :--- | :--- |
| 1, Leader | `basics.summary` and `extras.why`; the byline is `basics.name`, `basics.label`, `basics.location` | never (with nothing to say, the review says so in one line) |
| An essay per job | `work` | there are no jobs |
| In brief | jobs that have only a title and dates, two lines each under a thinner rule | there are none |
| Earlier | the older jobs, when there are more than fit | everything fits |
| Briefings | `projects`: the description first, then the rest, then the link | there are no projects |
| Method | `extras.how` and `skills`. "See 5 and 7" after a skill points at pieces that mention it | both are empty |
| Out of hours, the one boxed aside | `extras.outside` (or `interests`) and `extras.sideProject`, under the last numbered piece | all are empty |
| Background | `education` | there are no schools |
| Letters | `extras.next`, then `basics.email`, `basics.url`, `basics.profiles` | all are empty |

At most eight pieces get a number. When a résumé holds more, the older jobs become one piece and the remaining projects another; nothing is dropped. `basics.image` is not used: this review prints no pictures.

## Two voices

Upright text is the résumé's own wording. *Italics* are the review speaking as "we", and it only says what can be counted from the résumé: how long a post lasted, how many skills are listed, that no end date was given.

## Writing the headlines

Headlines are picked from the résumé: the first sentence of `why`, a job's or project's highlight that fits three lines, the first sentence of `how`. Between two highlights, the one that does not repeat a project already in the issue wins. To write your own, answer these and put the answers in `headlines`:

| Key in `headlines` | The prompt |
| :--- | :--- |
| `about` | What do you believe about your field that not everyone does? |
| a job's `name`, exactly as in the résumé | What was different when you left? |
| a project's `name` | What is the one fact people repeat about it? |
| `skills` | What do you do first that others do last? |
| `earlier`, `more` | What do the older jobs, or the smaller projects, add up to? |
| `contact` | What would you like to be written to about? |

Keep each under 84 letters and it will fit three lines.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `headlines` | an object, keys as above | Your own headline for a piece. |
| `voice` | `true` or `false` | `false` removes the review's own remarks in italics. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `outside`, `contact` | Which parts are printed. The order of the page does not follow this list. |
| `colors.paper`, `colors.ink`, `colors.rule`, `colors.grey`, `colors.tint` | a hex colour, `#rgb` or `#rrggbb` | The page, the text, everything red, the small labels, the boxed aside. |

## Fonts

Literata, with its optical sizes, and Libre Franklin. Noto Naskh Arabic, Noto Serif Hebrew, Noto Serif Devanagari and Noto Serif Bengali carry scripts those two lack. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- A job's title always stands on the line under its headline, so a long one never has to be moved into the kicker.
- The résumé has no town for a job, so the kicker names the employer and the years stand in the margin.
- The first paragraph gets a dropped initial only when it is long enough to stand beside three lines.
- Right-to-left résumés mirror the page: numbers hang on the right, notes on the left.
- Without scripts the tab is always in view, reads "1–8" and still opens the list.

## Not done yet

- The review's own labels ("Leader", "Next", "Letters") are in English only. Its remarks in italics are left out when the résumé is not mostly in Latin letters, but a French or Spanish résumé still gets them in English: set `voice` to `false`.
- Chinese, Japanese and Korean use the serif face on the visitor's own device.
