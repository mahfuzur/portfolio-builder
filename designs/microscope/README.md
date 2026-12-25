# Microscope

The view down an eyepiece onto a glass slide. Every part of the résumé is a stained sample on it, and four fixed powers go from the whole slide to one detail of one job. Cells swell and divide until there is one for each entry. Full brief: [126-microscope](../../briefs/126-microscope.md).

## What a visitor does

Presses a sample, a cell or a label, and that one thing becomes the whole field.

| | How |
| :--- | :--- |
| Go closer | Press anything in the field, roll the wheel over it, spread two fingers on it, or press `+` or Enter |
| Come back | Roll the wheel the other way, pinch, or press `-` or Escape |
| Go straight to a power | The four objectives. Each one names what it shows, so together they are also the way back |
| Move the slide | Drag it, or use the arrow keys. The notes follow whatever lies under the crosshair |
| At the two highest powers | The arrow keys go to the next cell, or the next detail of the same cell |
| Read on | The arrow under the notes turns the page, then goes to the next thing |
| Read it all | "Read as text" shows the whole résumé as one ordinary page |

One notch of the wheel is one power, never more. Every place has an address (`#experience/fernbank-studio`), so it can be shared.

## What it shows

| Résumé part | On the slide | At 10× | At 40×, with a label on each body | Left out when |
| :--- | :--- | :--- | :--- | :--- |
| `basics`, `extras`, `interests` | A lone round cell, and the end label with the name | The cell, with the person's own paragraph in the notes | `label` and place in the nucleus, then `why`, `how`, `next`, `outside`, the side project and each interest | there is no summary, label, place, extra or interest |
| `work` | Folded tissue | A round cell for each job, larger for a longer stay | The position in the nucleus, one body for each highlight, a teal one for the link | there are no jobs |
| `projects` | A smear | A rod for each project | The first highlight in the nucleus (else the description), then the other highlights, the keywords and the link | there are none |
| `skills` | Loose grains | A cluster for each group | A grain for each skill. At 100× the notes list the jobs and projects whose own words mention it | there are none |
| `education` | A dry mount | A crystal for each qualification. Crystals grow, they do not divide | Institution, subject, qualification, years, link | there is none |
| Contact links | The paper label at the far end, and the label button beside the objectives | The links, in the notes | There is nothing further, so those two objectives are switched off | there are none |

- The sentence beside the disc is the first sentence of `basics.summary`. If that is longer than 160 characters or holds a word of 30 letters or more, it is `label`; without a label, the newest job; without a job, the place.
- A field shows twelve cells at most (a rod eight bodies). With more, the last ones share one cluster cell, which divides in its turn when it is entered.
- Samples space out evenly over the slide when some are missing.
- `basics.image` is not used, as the brief asks.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which samples are on the slide. Their order is fixed. |
| `reticle` | `true` or `false` | The crosshair and its scale |
| `colors.surround` | a six-digit hex colour | The dark round the disc. Keep it dark. |
| `colors.field` | a six-digit hex colour | The lamp light in the disc. Keep it light. |
| `colors.cell` | a six-digit hex colour | The stain of cell bodies |
| `colors.nucleus` | a six-digit hex colour | The stain of nuclei and grains, and, lightened, the titles in the notes |
| `colors.link` | a six-digit hex colour | Link bodies, crystals and, slightly lightened, the links |
| `colors.note` | a six-digit hex colour | Text on the dark |

Fonts: Newsreader and Barlow Condensed (both SIL Open Font License), loaded at build time and served from your own site. Scripts they do not cover use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the disc in the middle, up to 80 percent of the window's height, name and objectives on the left, notes on the right.
- **Tablet (820px, upright):** name and sentence side by side, a large disc, the objectives in a row with the name of what each shows, and notes in two columns.
- **Phone (390px):** the disc fills the width, the objectives are 48px buttons, and the notes turn like pages. On a low phone the disc gives up some width so that the notes keep room.

The page is one screen. In a window lower than about 620px it grows and scrolls.

## Other states

- **Right-to-left résumés** mirror the page: name on the right, notes on the left, the slide and its leader lines turned round.
- **Reduced motion:** cells appear already divided, and a change of power is a cut.
- **Scripts off, or no WebGL 2:** a plain drawing of the slide whose samples link to the résumé below it, written out as headed lists.
- **At rest nothing is drawn.** The picture is only redrawn while the power changes, a colony grows or the slide is dragged, and it stops while the page is hidden.

## Files

`model.js` turns the résumé into a tree, `place.js` lays it out on the slide, `scene.js` says what is visible from one camera and how far a colony has divided, `scope.js` draws it, `Notes.jsx` is the panel, `Outline.jsx` the text version and `Still.jsx` the plain drawing.

## Not done yet

- The brief asks for violet titles. On the black they would be too dark to read, so in the notes the violet is mixed with white. The teal of the links is lightened a little too.
- Where the window is narrow for its height (1280x960, or anything between 1000px and about 1190px wide) the disc is a little smaller than 80 percent of the height, so that the text beside it keeps its room.
- On a phone the end label in the disc is blank: the name stands right above it.
- The words of the design itself ("On this slide", "Read on") are English only.
