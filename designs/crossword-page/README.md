# Crossword Page

The puzzle page of a newspaper, and every answer is a word from one person's working life. Grid on one side, clues on the other. Fill a word and the story behind it is typed out under its clue. Full brief: [026-crossword-page](../../briefs/026-crossword-page.md).

## What a visitor does

One short answer is pencilled in on arrival and its story types out, a second and a half in all, so it is clear how the page works. Then they click a square or a clue and type.

| Key | What it does |
| :--- | :--- |
| a letter | fills the square and moves on; a letter that is already right is stepped over |
| arrows, Home, End | move about the grid, and to the ends of the word |
| Space, or a second click on the square | turns from Across to Down |
| Tab, Shift Tab | the next clue, the one before; past the last clue Tab leaves the grid |
| Enter | goes to the clue in the list, where Show and Check are |

A finished word turns green, its clue is struck through and its story opens. The story ends with the clues it has just given a letter to. **Show** writes any answer in; **Check** strikes through the letters that are wrong; **Show every answer** opens the whole page for a visitor in a hurry. Nothing has to be solved to be read.

## What it shows

| Résumé part | Appears as | Left out when |
| :--- | :--- | :--- |
| `basics.name`, `basics.label`, first sentence of `basics.summary` | the header: the setter's byline and the note to solvers | only the name is always there |
| `work` | clues whose answers are employers, Across where they fit; each opens to role, years, summary and highlights | there are no jobs |
| `basics.location` | the setter's town, opening to the places the résumé mentions it | there is no town |
| `projects`, `extras.sideProject` | Down clues; each opens to what was made, what came of it, and the link | there are none |
| `skills` | short crossing answers; each opens to the sentences in the résumé where the word turns up | there are none |
| `education` | clues with a small cap: the subject, or the place of study | there is none |
| `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | the box "About the setter" | all are empty |
| `basics.email`, `basics.url`, `basics.profiles` | "Send your solution to", at the foot | all are empty |

Whatever does not fit the grid is listed under "Also" and opens with a press, so nothing is lost. `basics.image` is not used.

## How the grid is made

`place.js` tries many arrangements and keeps the one with the most, and the most important, words crossing. An answer is three to thirteen squares: a whole name, or one or two words of it with the rest given in the clue. The same résumé always gives the same grid. The search runs while the page is built and the result is written into the page; a browser does not repeat it.

- Under thirteen usable words, project keywords, the current job title, the region and interests join in as extra answers.
- Under five, a long employer name goes in word by word and the grid shrinks to nine squares.
- With nothing to place there is no grid, only the header and whatever else there is.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `note` | a text | Your own note to solvers in the header, in place of the first sentence of the summary. |
| `answers` | a whole number, 1 to 24 | The most answers the grid may hold. |
| `sections` | any of `work`, `place`, `projects`, `skills`, `education`, `about`, `contact` | Which parts give clues or are printed. |
| `colors.paper`, `ink`, `square`, `word`, `solved`, `rule` | a hex colour, `#rgb` or `#rrggbb` | The page, the type and black squares, the active square, the active word, solved letters and story titles, the hairlines. |

## Widths

- **Desktop (1280px):** two halves. The grid stays put on the left while the two clue lists scroll past on the right.
- **Tablet (820px):** 44px squares, with the clue in hand in a narrow column beside the grid. The lists stand side by side below.
- **Phone (390px):** 28px squares across the full width. The clue in hand is pinned under the grid while the lists go by. When a word is finished, "Read its story" goes to it.

## Scripts and fallbacks

One character to a square in any script. Chinese, Japanese and Korean wait for the input method to finish a character; Indic vowel signs join their letter. Accents are dropped from Latin and Greek answers, as in a printed crossword. Right-to-left résumés run Across from the right and swap the halves.

With reduced motion, letters and stories appear at once. With scripts off, the page is the list of clues with the answers and stories printed.

## Fonts

Newsreader (header and stories), Libre Franklin (clues), Patrick Hand (the pencil), with Noto Naskh Arabic and Noto Serif Hebrew for those scripts. All under the SIL Open Font License, loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Not done yet

- The page's own words ("Across", "The setter's employer", "Listed with") are in English only.
- The brief asks for the newest eight jobs in the grid. That is what the search aims at, but eight long names do not always cross in thirteen squares; the ones left over open under "Also". Jobs may then run Down.
- The opening story types faster than the usual forty characters a second, because the brief also asks for the whole opening to take a second and a half.
- A résumé has no town for each job, so the only town in the grid is the setter's own.
