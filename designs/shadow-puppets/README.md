# Shadow Puppets

A sheet of oiled paper in a wooden frame, lit from behind. Cut-out silhouettes on rods stand against it, and the name is cut through the card underneath. The visitor is the puppeteer. Full brief: [114-shadow-puppets](../../briefs/114-shadow-puppets.md).

## What a visitor does

- **Watches the lamp being lit.** The figure walks in from the wing, soft at first and sharp as it nears the paper, bows, and the first scene begins.
- **Takes a puppet by its wooden handle**, or by the silhouette. Sideways moves it along the paper. Up draws it away, so its shadow grows and softens; down presses it close.
- **Makes a tableau.** Dotted outlines show where the puppets of a scene go. With each within 40 pixels of its mark the lamp flares, the silhouettes flow into the shapes of that episode, and the caption tells it. Pulling one away ends the scene.
- **Picks up a puppet from the wings**, and the marks change to the next scene that uses it.
- **Or lets the scene set itself.** A card at the top, or the "Set the scene" button, puts every puppet in place. "All captions" opens the whole text as one page.

By keyboard, Tab goes to a handle, the arrows move the puppet 16 pixels, Enter puts it on its mark, and N goes to the next scene.

## What it shows

| Scene | Comes from | The silhouettes | No card when |
| :--- | :--- | :--- | :--- |
| About | `basics.summary`, `label`, `location`, `extras.why`, `how`, `outside` (or `interests`) | the figure alone | never, unless left out of `sections` |
| Education | `education` | a small figure in a tall doorway | it is empty |
| One for each job | `work` | the house becomes a workshop, school, hospital, shop, office, glasshouse, hall or station | it is empty |
| Early years | the oldest jobs, when there are more than fit on ten cards | the house changes with every page | all jobs have a card |
| Projects | `projects`, `extras.sideProject` | the boat becomes a thing the figure holds up, one for each project | both are empty |
| Skills | `skills` | a tree with a bough for each group and a word cut in each leaf | it is empty |
| Contact | `basics.email`, `url`, `profiles`, `extras.next` | a bird with a letter | all are empty |

The line under the name is the first sentence of the summary, or the job title when there is no summary or its first sentence is very long. Which building or object is drawn is picked from words in the résumé, then in rotation; it is never stated in words on the page, only in the description for screen readers.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `figure` | `"coat"`, `"jacket"`, `"skirt"`, `"chair"` (uses a wheelchair) or `"lantern"` | Who stands on the paper. The lantern is for no person at all. |
| `order` | `"life"` or `"recent"` | Education and jobs from the oldest on, or the newest job first and education after skills. |
| `sections` | any of `about`, `education`, `work`, `projects`, `skills`, `contact` | Which scenes exist. |
| `places` | employer name to `workshop`, `school`, `ward`, `shop`, `office`, `glasshouse`, `hall` or `depot`, as in `{ "Fernbank Studio": "school" }` | The building in that job's scene. |
| `objects` | project name to `bridge`, `book`, `loaf`, `machine`, `plant`, `lamp`, `jar`, `kite`, `bell` or `model` | The thing held up for that project. |
| `colors.glow`, `centre`, `edge` | a six-digit hex colour | The lit paper: its main tone, its brightest part and its corners. Letters and links use them too. |
| `colors.shadow`, `card`, `wood` | a six-digit hex colour | Silhouettes and name strip, caption card, frame. |

Fonts: Stardos Stencil for the name, Gentium Book Plus for the captions, and Noto faces for Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** wide paper, with the unused puppets standing out of focus in the wings. Caption title, text and buttons side by side.
- **Tablet (820px):** taller paper and larger puppets, the wings only looking in from the edges, the caption stacked under it. Here and on a phone only the puppets of the scene have handles.
- **Phone (390px):** an upright frame. The cards are pictures alone, in one row up to eight and two rows beyond that; the caption's title says which scene it is. Pages of the caption are shorter.

A phone held on its side is too low for the whole frame, so there the page scrolls.

## Other ways of seeing it

With reduced motion puppets and shapes change at once, and there is no walk and no flicker. Without scripts the first tableau is a still, already lit, and every caption follows as a page. When the name is in a right-to-left script the figure enters from the right, the scenes are mirrored and the cards run the other way. Names in scripts the stencil is not cut for are glowing letters on the card.

## How it is made

`shapes.js` holds every silhouette as an outline with holes, drawn for this design and belonging to no tradition. `outline.js` cuts two of them with the same number of points so that one can flow into the other. `figure.js` poses the jointed figure, `plan.js` says who stands where, `engine.js` moves them, and `content.js` turns the résumé into scenes.

## Not done yet

- The holes in a silhouette close and open again while it changes, instead of travelling, so that no light falls outside the card.
- On a phone or an upright tablet the other puppets have no handles in the wings; the cards and buttons reach every scene.
- A skill too long for its leaf, or beyond what the tree has room for, is only on the caption card.
- The person chooses the figure in `design.json`; the résumé has no field for it.
- Chinese, Japanese and Korean text uses the reader's own serif.
- The design's own words (scene names, buttons, hints) are in English, and buildings and objects are matched to English words.
