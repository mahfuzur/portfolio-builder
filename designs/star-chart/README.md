# Star Chart

An engraved map of an invented night sky, cream ink on deep blue and much larger than the screen. The visitor takes hold of it and drags. Whichever group of stars comes to the middle of the view is joined up, line by line, and then named in spaced capitals: each group is a job, a project, a course of study or a kind of skill. What has been joined stays joined, so the chart fills in as a record of the visit. Full brief: [128-star-chart](../../briefs/128-star-chart.md).

There are no real constellations, star names or zodiac signs, and the shapes mean nothing: each is worked out from the words of its entry only so that the same résumé always gets the same sky. The order of the lines is the order of the entry's points, not a rating.

## What it shows

| On the chart | Comes from | Left out when |
| :--- | :--- | :--- |
| The brightest star, with the name on a curve and one sentence | `basics.name`, `basics.label`, the first sentence of `basics.summary` (if it has 150 characters or fewer) | the label or the sentence is empty |
| That star's note | `basics.label`, `location`, `summary` | all are empty |
| The stars drawn round the name | `extras.why`, `extras.how`, `extras.outside` with `interests`, `extras.sideProject`, `extras.next` | each on its own |
| Constellations along the dotted path, oldest first | `work`: a star for the role, one for each highlight, one for the year it ended or for "now" | there are no jobs |
| The years on the path | the dates of `work` and `education` | there are no dates, or the year has no clear spot |
| Smaller constellations off the path | `projects`: description, highlights, keywords, the year it finished | there are none |
| A faint dotted line from a project to a job | see below | nothing ties them |
| The constellation at the rising edge, where the path begins | `education` | there is none |
| The hazy band, with small labelled stars in clusters | `skills` | there are none |
| Compass cartouche, pinned in a corner | `basics.email`, `basics.url`, `basics.profiles` | there are none |
| Magnitudes, the key by a corner of the sheet | the kinds of star in use | there are fewer than three |

The very small round dots are only sky. `basics.image` is not used: the sky needs no photograph.

- **Seven stars at most** in one constellation. Further points are in the note of its first star. A job with no highlights has a star for the role and one for the place. An entry with only a name is one star with a ring.
- **Labels are the opening words.** The whole text is in the star's note and in the index. A label with no clear spot is not drawn.
- **Which job a project belongs to:** one names the other in its text, or else the job its dates overlap most. Otherwise it stands on its own.
- **Skills:** sixty stars are labelled, shared out between the kinds. The rest are unlabelled and listed in the note. A skill has a dotted line round its cluster, not lines from star to star, because skills have no order.
- **Several places of study** share one constellation, with a star each.
- **A long name** leaves the curve and is set as a straight block.

## Finding the way

| | |
| :--- | :--- |
| Mouse, finger | Drag the sky, or use the wheel or a trackpad. Click a star, a label or a name to open its note. |
| Arrows at the foot | On to the next group, or back to the one before, in the order of the path. The name between them opens its note. |
| Locator | The round sky in the corner shows where the view is. Click it to go there. |
| Index of constellations | Every group and every star as a list. Each is a button that goes there. |
| Keyboard | Tab goes from one constellation to the next and joins it; Enter opens its note, where two arrows go from star to star. The arrow keys move the sky. Escape closes. |

With reduced motion the lines appear whole and the view jumps. The index is the page itself when scripts are off, when there is no canvas, and in print.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | What is on the chart. The order is fixed. `about` is the stars round the name; the name itself always stays. |
| `key` | `true` or `false` | The key of magnitudes. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | Which way the path runs. `auto` runs it from right to left when the name is in a right-to-left script. |
| `colors.sky`, `deep`, `ink`, `grid`, `chosen`, `path` | a hex colour, `#rgb` or `#rrggbb` | The sheet; the dark round it; stars, lettering and notes; the grid; the constellation in the middle; the path of the years. |

Fonts: Cinzel and Alegreya, with Noto Serif, Noto Naskh Arabic and Noto Serif Hebrew, Devanagari and Bengali for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

The sheet is laid out again for each size.

- **Desktop (1280px):** the contact cartouche with its compass rose, the arrows and the locator stand along the foot. Notes open beside their star.
- **Tablet (820px):** constellations are a little smaller and the sheet is taller. The cartouche loses its rose and gains 44px lines.
- **Phone (390px):** one constellation fills the width. The cartouche folds into a round button, notes rise from the bottom edge with their star kept in view above, and the index fills the screen.

## How it works

`model.js` turns the résumé into groups of stars. `figure.js` works out one group: it tries several hundred shapes and keeps the one whose stars, lines and labels stay clearest of each other. `chart.js` places the groups on the sheet, `draw.js` draws them, and `sky.js` is the camera, the hand and the pen. It draws only when something has changed.

## Not done yet

- The chart's own words ("Index of constellations", "Why I do this work", "Magnitudes") are in English whatever the résumé's language.
- Chinese, Japanese and Korean use a serif from the visitor's own device.
- A very long name of a job or project is cut after three lines on the chart. It is whole in the index and the note.
- On a phone held sideways a note covers most of the sky.
