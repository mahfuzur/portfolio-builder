# Particle Tracks

A career as a photographic print from a tank of liquid: pale dotted threads on black film. A beam comes in from one side, and wherever it meets a job or a project there is a bright knot. Open a knot and its tracks run out of it, stop, and stay. Full brief: [134-particle-tracks](../../briefs/134-particle-tracks.md).

The whole picture is drawn in code from the résumé. It copies no real photograph, instrument, laboratory or experiment, and it prints no measurements.

## What it shows

| On the film | Comes from | Left out when |
| :--- | :--- | :--- |
| Scanner's card: name and one sentence | `basics.name`; the first sentence of `basics.summary`, or `basics.label` when that is missing or long; `basics.location` | each on its own |
| The back of that card | `basics.summary`, `extras.why`, `extras.how`, `extras.outside` (or `interests`) | all are empty |
| Knots on the beam, oldest first | `work` | there are no jobs |
| Knots above and below the beam | `projects`, and `extras.sideProject` as the last one | there are none |
| Parallel tracks under the source of the beam, the latest where they do not all fit | `education` | there is none |
| Track key | `skills`: each group has a spiral of its own | there are no skills; then there is one kind of track and no key |
| Red pencil where the beam leaves the print | `extras.next` | it is empty |
| Strip along the edge | how many events, their years, `basics.email`, `url`, `profiles` | each on its own |

`basics.image` is not used: no photograph of a person belongs on this film.

## How tracks are derived

"What followed from" a job is not a field in a résumé. So a track never says that one thing caused another. It says that the résumé puts the two together, in one of these ways:

| Track | Stands for | Rule |
| :--- | :--- | :--- |
| Long arc | a result | one of the entry's `highlights` |
| Spiral | a skill | the skill is one of the project's `keywords`, or its name is written in the entry's own text, or `used` says so. "Waterfront" and "Waterfronts" count as one, and "Drainage" counts as "Grading and drainage". Names of three letters or fewer must match their capitals. |
| Straight | what a project was about | a project keyword that is not one of the skills |
| V in open film | a project | a V with no job behind it stands alone. It belongs with a job when `belongs` says so, or when at least half of the project's dates fall in that job's years. The film shows no line between the two, and the card says "dated in the same years", nothing more. |
| Faint, without a label | nothing | they fill out a thin spray. The curls on the beam, the dust and the stray tracks are the film's own too. |

An event draws nine tracks at most. When there is more, each kind gets a fair share, and the card lists everything: a number marks what is drawn, a dot what is not.

Projects without dates come after everything that has one. If any job has no date, all events keep the order of the résumé, turned round.

## Using it

- **Drag** the film, swipe, or turn the wheel. The marks on the strip show every event and where the window is; press or drag there to travel.
- **Open a knot** to run its tracks and unfold its card. Several can be open. A closed card leaves its tracks on the film.
- **Choose an entry in a track key** to light every track of that kind along the whole film, also at events nobody has opened yet. **Track key** on the strip has all kinds and every skill.
- **List** shows the same things as plain text.
- **Keyboard:** Tab goes through the events in date order and the film follows; left and right arrows do the same on a knot. Enter opens and moves into the card, Escape closes it and goes back.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `side`, `skills`, `education`, `next`, `contact` | Which parts are on the film. Their places are fixed. |
| `opening` | `true`, `false` | Whether the first event fires on its own when the beam reaches it. |
| `used` | `{ "Employer or project": ["Skill", ...] }` | Skills you say belong to an entry, by name. Names that match nothing are ignored. The ones here belong to the sample résumé: replace them with your own. |
| `belongs` | `{ "Project": "Employer" }` | Which job a project belongs with, when the dates do not tell. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | The side the beam comes from. `auto` puts it on the right when the name is in a right-to-left script. |
| `colors` | `film`, `cream`, `faint`, `yellow`, `red`, `paper` | Hex colours of 3 or 6 digits. Anything else is ignored. |

Fonts: Space Mono, Karla and Caveat, with Noto Sans Arabic and Hebrew for letters they lack. All SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** each card stands on the film just before its event, and the spray opens away from it.
- **Tablet (820px):** the film is tall, so each card hangs under its event on a pencilled arrow, with its key in two columns.
- **Phone (390px):** one event fills the window. Its card is a sheet over the lower half, and the film slides up so the spray stays in view. The first event fires, but its card stays folded so that the picture is seen first.

## How it runs

`model.js` turns the résumé into events and tracks, `layout.js` places them, `tracks.js` holds the shapes, and `film.js` draws. The film is cut into canvas tiles that scroll with the page, and only those near the window exist. Dots are added as a track grows; after that nothing is redrawn and no timer runs. The same résumé always gives the same print.

With reduced motion the tracks are there at once and the beam does not travel. Without scripts, or without canvas, the page is a list of headings that expand. That list is also what is printed.

## Not done yet

- The brief asks for a print about three screens wide. Seven events make about four on a desktop, because every event keeps free film for its card.
- The brief calls spirals "skills picked up" and a V "a later project that came out of this one". A résumé says neither, so the key says "Spiral" with the skill group's name, and "dated in the same years".
- Small text on the film is lighter than the brief's faint track colour, which is too dark to read at that size.
- Chinese, Japanese, Korean and other scripts outside the fonts above use the visitor's own fonts.
- The design's own words are English.
