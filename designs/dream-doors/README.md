# Dream Doors

Painted skies over an empty plain. Each scene is a full screen, and the next one is already there, small and moving, inside an opening in the scene you are standing in. Scrolling walks you through. The light goes one way, from a teal noon through peach dusk to a navy night. Full brief: [008-dream-doors](../../briefs/008-dream-doors.md).

## What it shows

| Scene | Comes from | The way on | Hidden when |
| :--- | :--- | :--- | :--- |
| A plain with somebody cut out of the air | `basics.name`; the first sentence of `basics.summary`; `basics.label` and the place | the figure-shaped gap, the same outline for everyone | never |
| **About:** a ladder leaning on a cloud | `extras.why`, then the rest of `basics.summary` | a window in the cloud | both are empty |
| **Path:** a row of doors, each taller than the last, opened by a small walker | `education` first, then `work`, oldest first | the last, red door | both are empty |
| **Skills:** three stairs and a clock that will not keep time | `skills` in three labelled windows, `extras.how`, `extras.next` | a window at the top of the stairs | all are empty |
| **Outside:** a flower far too large | `extras.outside`, `interests`, `extras.sideProject` | the heart of the flower | all are empty |
| **Work:** a wall of windows | `projects`: nine windows, the rest as a list | a keyhole | there are no projects |
| **Contact:** a night with two lit doors | `basics.email`, `basics.profiles`, `basics.url`: the first two links are the doors, the rest stand above them | | all are empty |

When a scene is hidden, the opening before it shows the one after.

Things that answer: the clock's hands trail after the pointer and drift back to the visitor's own time; the flower's petals lean towards the pointer; the cord on the lamp puts the moon to sleep.

### What stands behind the doors and windows

One object from a kit of sixteen: `clock`, `bird`, `fish`, `key`, `umbrella`, `teacup`, `book`, `lamp`, `boat`, `chair`, `kite`, `suitcase`, `shell`, `can`, `bell`, `pencil`. It is chosen by the project's keywords, then by words in the title and text, then by a number made from the title. None comes twice until all sixteen are out.

Each breaks exactly one rule: it floats, it is far too large, it has weather inside it, it throws the shadow of something else, or it is made of sky. The bird (an envelope that refolds itself) and the fish always float.

### Phone, tablet and desktop

Every scene has three compositions. On a phone the text is at the top and the opening low and to the right. On a tablet held upright the name runs across the page with the first sentence beside the figure, the ladder crosses the whole scene, and doors and windows stand two by two, each taller than the last; a job that is alone has its text beside its door. On a desktop everything spreads sideways. The tablet's compositions are used from 600px wide, between the proportions 5:8 and 4:5; narrower upright screens get the phone's and wider ones the desktop's.

### Long and short résumés

Text is set as large as its place allows. What still does not fit is on a slip of paper behind a link such as "4 more", which works without scripts. Up to six doors or three windows stand side by side, fewer when their texts are long; past that the row pans as the page scrolls. A phone shows one at a time and a tablet two. A name in a right-to-left script mirrors every scene.

With reduced motion, without scripts, or on a screen less than 600px high, the same scenes are stacked as ordinary sections.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `skills`, `outside`, `projects`, `contact` | Which scenes appear. Remove one to hide it. The order is fixed, because the light only travels one way. |
| `colors.accent` | a hex colour of 3 or 6 digits | The one strong colour in each scene: the walker's scarf, the last door, the flower, the lamp's cord. |
| `objects` | `{ "Title of a job or project": "teacup" }` | Chooses the object behind that door or window. The name must be one from the kit above. |

Fonts: Bodoni Moda and Alegreya Sans, with Noto Serif, Noto Serif Hebrew, Noto Naskh Arabic and Noto Serif SC for other scripts (all SIL Open Font License), loaded at build time and served from your own site. A visitor's browser fetches the Noto files only when the page has such letters.

The clouds and the paper grain in `art/` were drawn by a small program written for this design.

## Files

`engine.js` is the one animation loop and the passage through an opening. `shapes.js` holds the outlines of the openings. `model.js` turns the résumé into scenes. `fit.js` and `entry.jsx` estimate how much text fits. In the scenes, `m` holds a thing's place on a phone and `t` its place on a tablet. `things/kit.js` is the object kit, and `scenes/` has one file per scene.

## Not done yet

- The brief's table has no place for life outside work or a side project. They have a scene of their own, the flower.
- Two scenes stretch "one broken rule per scene": the stairs float as well as holding the clock, and the night's lamp has a moon for a bulb and the moon has an eye.
- Of the interests, the first six are listed when `extras.outside` is filled in too.
- The clouds are soft painted pictures, not the flat gouache blobs the brief asks for.
- Scripts other than Latin, Greek, Cyrillic, Hebrew, Arabic and Chinese use the visitor's own serif, not a Noto face.
- The headings ("How I got here", "Some of the work") are in English whatever the résumé's language.
- A résumé without a contact part ends at dusk or earlier: the night belongs to the contact scene.
