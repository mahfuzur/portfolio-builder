# Molecule Model

A ball-and-stick kit laid out on a pale bench. One model stands in the middle and can be taken in the hand: it is a job. Its balls are the skills that job called for, its sticks are the projects that joined them. The other jobs wait as small models on a shelf behind. Full brief: [143-molecule-model](../../briefs/143-molecule-model.md).

**This is not chemistry.** The shapes are only a picture of links written in the résumé. They stand for no real compound, there are no formulas, element names or letters, and any likeness to one is an accident of how many balls were joined.

## What a visitor does

- **Drag** anywhere on the bench to turn the model. Let go in mid-turn and it keeps the spin for two seconds. It always stands on the bench on its lowest ball.
- **Pull a ball.** Its sticks stretch and say the name of the project they stand for; let go and it springs home. The same skill lights up in every model on the shelf, and the rest go pale.
- **Press** a ball, a stick, a small model, the tray, the card or the lid, and the panel says what it is. A ball quotes the line of the résumé that put it there.
- **Bring a model to the front** by pressing it on the shelf. On a phone the shelf is a row of dots.
- **Turn the card over** for the person's own paragraph.

## What it shows

| On the bench | Comes from | Left out when |
| :--- | :--- | :--- |
| The card | `basics.name`; the first sentence of `summary`, or `label` | the sentence, when both are empty |
| Its back, and its text in the panel | `summary`, `label`, `location`, `extras.why`, `how`, `outside` (or `interests`), `next` | each on its own |
| One model a job, the newest at the front | `work` | there are no jobs |
| Coloured balls, larger for more years in dated jobs | `skills`, and `projects[].keywords` that are not in `skills` | |
| Named sticks | `projects` | |
| A small grey model at the start of the shelf | `education`: one ball each, or a course and its school when there is only one | there is none |
| "Other projects", at the end of the shelf | projects that belong to no job | none of them joins two skills |
| The tray of loose pieces | skills that no job or project puts into words; projects that join no two skills; `extras.sideProject` | nothing is loose |
| The lid: colour key and links | the groups of `skills`; `email`, `url`, `profiles` | each half when it is empty |

`basics.image` is not used: the brief asks for a card without a photo.

There are four colours. The first three groups in `skills` take one each. The dark one is for a fourth group, for project keywords, or for "Everything else" when there are more.

## How balls and sticks are derived

Nothing is guessed from general knowledge, and there is no setting that adds a link the résumé does not have.

**A ball** belongs to a job when the job's `summary` or `highlights` name the skill, or when a project done in that job does, in its text or its `keywords`. Capitals and plurals do not matter ("waterfront" is "Waterfronts"), except that names of three letters or fewer must match their capitals. The keyword "Drainage" stands for "Grading and drainage".

A résumé often uses another word for a skill than its own list does. The `words` setting says which words those are: `"Physical models": ["models"]`. They only count where the résumé really has them.

**A named stick** is a project that named both of its balls. A project with three to six skills joins them in a ring, so not every pair has a stick, but every stick is true. Two or three parallel sticks mean that as many projects (or more) needed the same pair.

**A plain stick** has no project. It joins what is left, so that the model holds together, and means only that both balls belong to the same job.

**A grey ball** bears the role, in a job whose text names no skill or only one. No others are made up for it.

**A project belongs to a job** when `belongs` says so, when either names the other in its text, or when its dates fall inside exactly one job. The panel says when dates were the only reason.

A model has fourteen balls at most: those most of its projects share. The panel names the rest.

To add a ball or a stick, write the skill in the job's text or the project's `keywords`.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `words` | `{ "Skill": ["other word", ...] }` | Other words this résumé uses for a skill, matched as written, whole words, any capitals. The ones here belong to the sample résumé: replace them with your own. |
| `belongs` | `{ "Project": "Employer" }` | Which job a project was done in. An empty text puts it outside all jobs. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are used. The card always has the name. |
| `spin` | `true` or `false` | Whether the model turns slowly by itself until it is touched. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` mirrors the bench and puts the panel on the left when the name and summary are mostly in a right-to-left script. |
| `colors` | `bench`, `ink`, `first`, `second`, `third`, `stick` | Six-digit hex colours. `ink` is the text and the fourth family. |

A value that is not valid is ignored.

Fonts: Urbanist and Sometype Mono (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the whole bench, with the panel down the side.
- **Tablet (820px):** the bench across the top, and under it the panel in two columns: what was last touched, and the outline of everything. The lid is one large button, and its links are in the panel.
- **Phone (390px):** the top half is the model with the card in front of it. The shelf is a row of 44px dots, five at a time, and the panel fills the lower half. The lid is a button in the panel. The tray is not drawn; its contents are in the outline.

## Keyboard, and without 3D

Tab goes through the balls and then the sticks. The arrow keys turn the model fifteen degrees, `[` and `]` change it, Enter chooses, Escape goes back to the job.

Turning is never needed to read. The panel ends in an outline with every job, project, skill and link as ordinary text, and that is also what is printed. Without scripts or WebGL 2 the page is that outline, with a flat drawing of each model beside its job.

With reduced motion there is no opening turn, no slow turning, no coasting and no spring. The model still follows the hand.

The picture is drawn only while something moves, and never while the page is hidden.

## How it works

- `model.js` finds the skills in the text and makes balls and sticks; `words.js` does the matching.
- `shape.js` settles each model with springs, turns its broadest side forward and keeps the tidiest of eight tries. The same résumé always gives the same shapes.
- `scene.js` is the bench, built from spheres, rods and boxes with three. There are no model files and no images.
- The card and the lid's label are ordinary HTML laid flat under the picture and seen through windows in it, so their text is real, their links work, and shadows still fall on them.
- `Live.jsx` is the page with the bench, `Text.jsx` its words, `Plain.jsx` the page without it.

## Not done yet

- Balls are sized by the length of the jobs that name them, which is not always the same as years of use.
- Names over eighteen characters are shortened on the model, as the brief asks. The full name is in the panel.
- When balls stand in front of each other the name of the one behind is hidden until the model turns.
- Letters that Urbanist does not have use the visitor's own fonts, and the design's own words are English.
- A name card on the bench is seen at a slant. A very long name is set small there; it is large in the panel once the card is turned.
