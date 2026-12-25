# Constructivist Poster

A wall of agitprop sheets in red, black and cream. Every part of the résumé is one leaning poster: first a slogan, then, as a black bar slides out of the way, the proof that was under it. Full brief: [051-constructivist-poster](../../briefs/051-constructivist-poster.md).

## What a visitor does

- **Scrolls.** The sheet stays pinned. First the slogan is alone, then the bar slides up its own slope and uncovers an upright box, and the sheet's lines (jobs, circles, rungs, arrows, links) drive in. Scrolling on proves each line in turn, then a red wedge wipes to the next sheet in half a second.
- **Presses a line.** Any job strip, circle, rung or arrow brings up its own proof in the box.
- **Uses the squares** down the side (along the bottom on a phone) to go to any sheet, or the **arrow keys, space, Home and End**. A jump is always one wipe, however far it goes.
- **Reads on.** A proof longer than 60 words is trimmed; "Read on" opens the rest in place.

## What it shows

| Sheet | Comes from | No sheet when |
| :--- | :--- | :--- |
| Opening | `basics.name` one word to a line, `label`, the first sentence of `summary` on the wedge, all of it in the box | never; without a summary it has no box, and a current job takes the caption |
| "Here is why" | `extras.why`, `extras.how` | both are empty |
| "The work so far" | `work`, five numbered strips to a sheet | there is no work |
| "Things made" | `projects`, four circles to a sheet | there are no projects |
| "Tools in hand" | `skills`, four rungs to a sheet | there are no skills |
| "Learned here" | `education`, three arrows to a sheet | there is no education |
| "Off the clock" | `extras.outside` (or `interests`), `extras.sideProject` | all are empty |
| "Write today" | `basics.email`, `url`, `profiles` (five on the cone, all of them in the box), `extras.next` | there is no link |

A longer list prints more sheets of the same poster, marked "Sheet 2 of 3". `extras.next` moves to "Here is why" when there is no contact sheet.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `slogans` | an object with any of `why`, `work`, `projects`, `skills`, `education`, `outside`, `contact` | Your own slogan for a sheet, up to 60 characters. It is sized to fit, and set one word to a line on a phone. Leave one out to keep the default. |
| `sections` | a list of any of `about`, `why`, `work`, `projects`, `skills`, `education`, `outside`, `contact` | Which sheets hang, and in what order. The opening sheet always hangs. |
| `colors` | an object with any of `paper`, `red`, `black`, `grey`, `maroon`, each a hex colour like `#d1271b` | The inks and the paper. `grey` is the mid tone of the cut-outs, `maroon` the small labels. |

Fonts: Anton, Oswald and PT Serif, with Noto Sans for Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site. Slogans in Cyrillic are set in heavy Oswald, because Anton has no Cyrillic.

## Widths

- **Desktop (1280px):** everything leans at 20 degrees, the slogan at upper left, the box at lower right, the cut-out opposite.
- **Tablet (820px, upright):** the same slope on a tall sheet: larger slogans over full-width strips, cut-outs below them, a wider box.
- **Phone (390px):** the slope drops to 12 degrees and slogans go one word to a line. The slogan fills the sheet, then draws back to make room for its lines. The box is a full-width block and the squares are a 44px bar with one square per section.

In a window less than 560px high, and without scripts, the sheets are not pinned: they stack as one long page with every proof open.

With reduced motion wipes become cuts, the opening is still, and slogan and box show together. A name in a right-to-left script turns the whole wall round.

## Files

`model.js` turns the résumé into sheets, `fit.js` works out type sizes from a table of letter widths, `halftone.js` draws the cut-outs as dots, `engine.js` runs scrolling, keys and the wipe, `Sheet.jsx` and `Box.jsx` are the page.

## Not done yet

- **Projects:** the brief sets two lines of result beside each circle. Four circles, a slogan and a box leave no room for readable text there, so the results stand in the box, one project at a time.
- **Extra sheets:** the brief's table has no sheet for `extras` or `interests`. "Here is why" and "Off the clock" were added for them in the same style.
- **Chinese, Japanese and Korean** use the heaviest face on the visitor's device: the matching Noto fonts would add several megabytes to every build.
- **Labels** such as "Read on", "See it" and "3 jobs" are in English only.
