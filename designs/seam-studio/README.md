# Seam Studio

A white page with a seam through its pictures. On one side of the line things are finished, flat and solid; on the other the same things are still a plan in thin blue outline. The visitor drags the seam. Full brief: [009-seam-studio](../../briefs/009-seam-studio.md).

## What a visitor does

- **Drags the seam** across the marble run on the opening screen: by its round handle, by pressing anywhere in the picture, with the arrow keys (steps of 5 percent, Page Up and Page Down for 20, Home and End), or with the buttons under it. The word in the greeting turns with it: plan, make, check.
- **Scrolls the career.** A marble rolls along a track of square tiles, and each tile is built as it passes.
- **Points at a project**, or tabs to its link, and its half-drawn picture completes. On a touch screen it completes as the row reaches the middle of the screen.
- **Drags the seam once more** through the name at the foot of the page.

## At three widths

- **Desktop:** the name hangs left of the machine, tiles stand four to a row, skills sit beside the projects.
- **Tablet:** name and label share the top, the machine has the full width under them, tiles stand two to a row, and skills run in columns below the projects.
- **Phone:** each picture has the full width above its text, one tile to a row, and the track zigzags down the page.

## What it shows

| Part | Comes from | Hidden when |
| :--- | :--- | :--- |
| Greeting | `basics.name`, `basics.label`, `basics.location` | never; label and place go when empty |
| About | `basics.summary`, `extras.why` | both are empty |
| The track | `education`, then `work`, oldest first, then `extras.next` as a last tile that stays a plan | there is no job and no school |
| Projects | `projects`, ten rows, the rest behind a button | there are none |
| Skills | `skills` | there are none |
| Notes | `extras.how`, `extras.outside` (or `interests`), `extras.sideProject` | all are empty |
| Sign-off | `basics.name`, `basics.email`, `basics.url`, `basics.profiles` | the links go when there are none |

The track holds twelve tiles at most. Beyond that the oldest chapters share one "Earlier" tile with a list.

Every picture is drawn from code: the forms on the tiles come from a kit of twenty, and a project's picture is worked out from its title, so the same title always gives the same picture.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | Text and the dark parts of built things |
| `colors.blueprint` | a hex colour | The drawing, the seam and the links |
| `colors.built` | a hex colour | The bright parts of built things, and the marbles |
| `seam` | a number from 10 to 90 | Where the seam comes to rest, in percent |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `extras`, `contact` | Which parts show. Their order on the page is fixed. |
| `objects` | for example `{ "Fernbank Studio": "tree" }` | Chooses the form for a tile by employer, school or job title. Without it, words in the title decide, then the kit is used in turn. |
| `marbleCursor` | `true` or `false` | Whether a mouse pointer turns into a marble |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the whole page, pictures too, when the résumé is mostly in a right-to-left script |
| `words` | see below | The page's own words, for changing or translating them |

Forms: `house`, `desk`, `tower`, `bridge`, `tent`, `ship`, `tree`, `lamp`, `books`, `stall`, `school`, `crane`, `windmill`, `gate`, `ladder`, `easel`, `bench`, `cart`, `oven`, `clock`.

Words: `hello`, `how`, `verbs` (a list of exactly three), `about`, `why`, `experience`, `earlier`, `next`, `projects`, `more`, `visit`, `skills`, `approach`, `outside`, `side`, `contact`, `email`, `website`, `pause`, `play`, `seam`, `drawing` and `picture` (the last three are read out by screen readers). The defaults are at the top of `model.js`.

Fonts: Host Grotesk, with Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for other scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Without motion or scripts

With reduced motion the marbles stand still until Play is pressed, the seam rests at the midpoint and can still be dragged, and the track stands built. Without scripts every picture is in the page and shown built, except the "What comes next" tile, which is a plan by meaning.

## Not done yet

- The names of the forms in a picture's description for screen readers ("Drawing: tree") are always in English.
- Chinese, Japanese, Korean and other scripts outside the four fonts above use the visitor's own system font (Noto Sans where installed). Bundling those Noto fonts would add many megabytes to every site.
- In the career the seam runs in the reading direction on every row. The ramp that carries the marble back to the next row changes from line to solid in one go, without a seam.
