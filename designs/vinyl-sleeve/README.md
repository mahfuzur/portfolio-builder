# Vinyl Sleeve

A record sleeve standing in the slot of a turntable. The front is an album cover with the person's name as the artist and the first sentence of their summary as the title. Open it, put the needle on a track, and the sleeve shows that track's notes. Full brief: [115-vinyl-sleeve](../../briefs/115-vinyl-sleeve.md).

## What it shows

| Résumé part | Appears as | Left out when |
| :--- | :--- | :--- |
| `basics.name`, `basics.label`, `basics.location` | the cover, the spine and the centre label | only the name is always there |
| `basics.summary`, `extras.why` | the title on the cover (first sentence), and the opening of the liner notes | both are empty |
| `work` | the tracks of side A, newest first | there are no jobs: side B takes its place |
| `projects` | the first tracks of side B, and "Featuring" under a job whose own text names the project | there are no projects: `education` and `skills` take their place |
| `extras.sideProject`, `how`, `outside` (with `interests`), `next` | the last tracks of side B | each when it is empty |
| `skills` | "Credits" on the back cover | there are none |
| `education` | "Recorded at" on the back cover | there is none |
| `basics.email`, `basics.url`, `basics.profiles` | the address lines of the centre label, and "Write to" on the back cover | all are empty |

`basics.image` is not used: the cover needs no photo.

- **Bands.** A track's band on the record is as wide as the job or project was long. One without dates gets a middling width, and none is so narrow that it cannot be pressed.
- **Lengths** are years:months when both dates name a month, and whole years when they do not. A current job is counted up to today.
- **Many entries.** A side holds seven tracks. More fill a second disc, whose edge shows at the mouth of the sleeve. Beyond two discs, the rest are listed in full as bonus tracks under the liner notes.
- **One side only.** With nothing for side B there is no flip button and the label reads "Single-sided".
- **The cover** is drawn from the letters of the name: two shapes and a stripe in two inks, with one overlap. The same name always gets the same cover.
- **The catalogue number** is the person's initials and the number of tracks. It can be set.

## Using it

- Turn the dial by dragging round it or with the wheel, or press it to move on one stop. Press the record where you want the needle, press a track in the list, or carry the arm over by hand.
- From the keyboard, Up and Down step through the tracks and F flips the record. The dial is a slider: with it focused, the arrows, Home and End turn it. In the notes, the arrows scroll.
- Notes appear line by line as the needle crosses the band. "Show it all", or a press on the text, skips that. A track played before shows its notes at once.
- Press the centre label to bring it closer and use its links.
- "Crackle" adds the sound of a record's surface, made in the browser. It is off until pressed. There is no music.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `catalogue` | a text, 14 characters at most | The catalogue number. Empty: made from the initials and the number of tracks. |
| `opening` | `true` or `false` | Whether the record slides out of the sleeve when the page opens, or already lies on the platter. |
| `sections` | any of `about`, `work`, `projects`, `more`, `skills`, `education`, `contact` | Which parts are pressed and printed. `more` is the group from `extras` and `interests` at the end of side B. |
| `colors.sleeve`, `teal`, `tomato`, `vinyl`, `plinth`, `text` | a hex colour, `#rgb` or `#rrggbb` | The card, the two inks, the record, the wood, the type. On a pale plinth its lettering turns dark. |

## Widths

- **Desktop (1280px):** two equal halves, the sleeve on the left and the turntable on the right. The opened cover stays in sight as a narrow edge; press it to close the sleeve.
- **Tablet (820px, upright):** the turntable above with its controls beside it, and below it the gatefold lying open, track list on one panel and notes on the other.
- **Phone (390px):** the turntable keeps the top 45 percent, the sleeve scrolls below it, and the dial floats at the lower right.

## Scripts and fallbacks

With reduced motion the disc does not turn, the arm jumps and notes appear whole. With scripts off, the page is the sleeve alone: cover, every track with its notes, credits and contact. If scripts are on but do not arrive, that page appears after six seconds. For a name in a right-to-left script the halves swap and the cover opens the other way; the record still turns clockwise.

## Fonts

Young Serif (name, title, track names), Work Sans (notes), Space Mono (catalogue number, lengths), with Noto Naskh Arabic, Noto Serif Hebrew, Noto Serif Devanagari and Noto Serif Bengali for those scripts. All under the SIL Open Font License, loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Not done yet

- The halves fill the window, so they are true squares only when the window is twice as wide as it is high.
- The page's own words ("Side A", "Liner notes", "How I work") are in English only.
