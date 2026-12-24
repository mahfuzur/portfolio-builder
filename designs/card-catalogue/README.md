# Card Catalogue

An oak cabinet of small drawers with brass pulls and typed labels. The visitor pulls a drawer, thumbs through the cards standing in it, lifts one out to read, and follows its "See also" line to a card in another drawer. Full brief: [029-card-catalogue](../../briefs/029-card-catalogue.md).

## What it shows

| Part | Comes from | Hidden when |
| :--- | :--- | :--- |
| Brass plate | `basics.name`, `basics.label`, `basics.location` | never; the lines under the name go when empty |
| Card propped on the cornice | the first sentence of `basics.summary`, or else of `extras.why` or `extras.how` | all are empty |
| About | main entry: label, place, `summary`, `extras.why`; a card for `extras.how` and `extras.next`; a card for `extras.outside` and `interests` | all are empty |
| Work | one card per job, newest first, eight cards to a drawer | there are no jobs |
| Projects | one card per project, in alphabetical order, with `extras.sideProject` filed among them | there are none |
| Skills | a guide with a raised tab per group, and a card behind it per keyword | there are no skills |
| Study | one card per qualification | there is no education |
| Enquiries | one request slip each for `basics.email`, `basics.url` and every profile with a link | there are none |

A card holds 60 words. Longer text goes on to a card filed directly behind.

**Call marks** are a letter for the drawer, the years, and the first three letters of the heading.

**Tracings** ("See also") are worked out in `catalogue.js` from the résumé alone: a skill named in a job or project, a project and an employer that name each other or else share the same years, one job and the next, a qualification and the job after it. A card with none of these leads back to the main entry.

**The cabinet** is as many drawers as there are to fill, in rows of three or four (two on a phone). When one or two drawers more would make a full six, nine or twelve, a well-filled drawer is split in two. A short last row gets wider drawers. One or two drawers make a small case.

## Using it

| | |
| :--- | :--- |
| Mouse | Click a drawer. Point at a card to tip to it, click to lift it out. The wheel thumbs through. Click the pull, the cabinet, or another drawer to shut. |
| Touch | Tap a drawer, flick up or down for one card at a time, tap a card to lift it out. |
| Keyboard | Tab to a drawer, Enter to open. Up and Right go to the card behind, Down and Left to the one in front, Home and End to the first and last. Enter lifts a card, Escape puts it back, Escape again shuts the drawer. |

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `study`, `enquiries` | Which drawers there are, and their order. |
| `labels.<section>` | a short text | What is typed on that section's drawers. |
| `ajar` | `true` or `false` | Whether the first drawer runs out a hand's width when the page opens. |
| `colors.oak`, `colors.shadow` | a hex colour | The wood, and the wood in shadow. The grain is laid over whatever colour is given. |
| `colors.brass` | a hex colour | Plate, label frames and pulls. |
| `colors.stock`, `colors.ink`, `colors.red` | a hex colour | The cards, the typing, the headings. |
| `colors.wall` | a hex colour | The wall behind the cabinet. |

Fonts: Cutive Mono, Libre Caslon Display and, for Greek and Cyrillic, Noto Sans Mono (all SIL Open Font License), loaded at build time and served from your own site. `oak.webp` and `oak-upright.webp` are generated grain, made from stretched noise for this design.

## Widths

- **Desktop (1280px):** three or four drawers to a row. An open drawer moves to the left and the lifted card is held beside it.
- **Tablet (820px):** a tall cabinet, two or three drawers to a row. The lifted card is held above the open drawer.
- **Phone (390px):** two drawers to a row and the page scrolls. An open drawer fills the screen, with larger labels and cards further apart. A lifted card has its call mark on top and one tracing to a line.

Without scripts, or if they fail to load, the cabinet is a contents page: each drawer links to its cards, laid out open further down. With reduced motion, drawers and cards change state at once.

## Not done yet

- The brief tips the card being read forward. Here the cards in front of it tip forward, by the same 18 degrees, and the one being read stands clear behind them: tipped forward itself, its face would point at the floor.
- The brief's Noto monospace exists on Google Fonts for Greek and Cyrillic only. Chinese, Japanese, Korean, Hebrew and Arabic use the visitor's own Noto or system font.
- For right-to-left text each card mirrors, call mark included, but the cabinet does not.
- The words the design adds itself ("See also", "Put back", "How I work") are in English. Only the drawer labels can be changed in settings.
- Tracings from skills match whole words after trimming common endings, so a skill described in other words is not found.
