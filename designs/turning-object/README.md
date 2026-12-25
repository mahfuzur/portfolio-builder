# Turning Object

A pale empty room, a soft shadow, and one piece of unglazed clay floating above it with the person's name cut into it. The object is the navigation: turn it and another part of the résumé comes round, and the whole form changes on the way. Full brief: [189-turning-object](../../briefs/189-turning-object.md).

The object is made in code. There are no model files and no pictures, and it is not a copy of any known work.

## What a visitor does

- **Drags** the object sideways. It follows with some weight, and let go it swings to rest on the nearest side. Pulled up or down it tilts by twenty degrees at most and comes back.
- **Stops half way.** Between two sides the form is half of each, and it stays there as long as it is held.
- **Presses beside the object** to turn it that way, for a hand that cannot drag.
- **Presses a step, a plane or a flute.** It pales, and its entry in the column is marked and brought into view. Pointing at an entry lights its part. The names of projects are buttons that do the same.

| Key | |
| :--- | :--- |
| Left, Right | turn one side |
| Shift with Left or Right | turn a sixth of a side, and stay there |
| Up, Down, Home, End (on the object) | tilt, first side, last side |
| Tab | shows a plain row of section buttons, then goes through the words; the object turns to whatever has focus |

A side has its own address (`#experience`, `#projects`), and the page opens on it.

## What each side is

| Side | Form | Comes from | Not a side when |
| :--- | :--- | :--- | :--- |
| About | a smooth pebble with the name | `basics.name`; the first sentence of `summary` (or `label`) below it; in the column the rest of `summary`, `label`, `location`, `extras.why`, `how`, `outside` (or `interests`), `next` | always there |
| Experience | terraces, one step a job, the newest on top, each with the year it began | `work` | there are no jobs |
| Projects | a stone struck into flat planes, one numbered plane a project | `projects`, then `extras.sideProject` as the last plane | there are none |
| Skills | a drum with one flute a group | `skills` | there are none |
| Education | a plain block on a plinth | `education` | there is none |
| Contact | a ring, with the first link in its hole | `email`, `url`, `profiles` | all are empty |

- Six sides stand 60 degrees apart, two make a front and a back.
- With more than eight jobs the lowest step stands for all the older ones and is marked "Earlier". The column lists every job.
- Twelve projects get a plane. The rest are in the column, without a number. Planes without a number stand for nothing.
- The face takes two lines of eighteen characters, broken after a word or a hyphen. A longer name goes to the column, and the face carries initials.
- `basics.image` is not used: the object replaces a portrait.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sides there are. The order is fixed. Without `about` the pebble keeps the name and the sentence, and its column is empty. |
| `opening` | `true` or `false` | The start, in which a plain ball makes a quarter turn and flattens into the pebble. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` puts the column at the lower right and reverses the turning when the name and summary are mostly in a right-to-left script. |
| `colors` | `space`, `clay`, `shade`, `ink`, `highlight`, `link` | Six-digit hex colours. |

A value that is not valid is ignored.

Fonts: Sora and Azeret Mono (SIL Open Font License), loaded at build time and served from your own site. Letters they do not have are cut from the visitor's own system font.

## Widths

- **Desktop (1280px):** the object in the middle, the sentence under it, the column at the lower left.
- **Tablet (820px):** the object in the upper half, the words below in two columns.
- **Phone (390px):** the object in the upper half, where a swipe anywhere turns it, and the words in one column below. A phone on its side puts them next to each other.

The page itself does not scroll. A long column does, and fades where it goes on.

## Without turning, and without 3D

Every section is real, headed text in the page at all times, so a screen reader never needs the object. The side that comes round is announced. Without scripts or WebGL 2 the page is an ordinary one with a flat drawing of the pebble at its head, and that is also what is printed, without the drawing. With reduced motion there is no opening and sides change by a cut.

Nothing is drawn unless something moves, and never while the page is hidden.

## How it works

- `model.js` turns the résumé into sides.
- `forms.js` writes every form as positions for the same net of points, so each point has a place in all of them. Points gather at edges and creases. The ring is a column bent round until its ends meet, which is why it opens and closes as a hook.
- `shaders.js` blends the two forms on either side of the present angle, and shades the clay. How much sky each point sees is worked out once for each form.
- `carve.js` draws the letters that are cut in.
- `scene.js` holds the light, the shadow and the weight of the object.
- `Words.jsx` is the column, and the page without the object.

## Not done yet

- The word "Projects" can run a little over the edge of its plane onto the next.
- The upright front of the Education block shows hardly any of the clay's flecks.
- The number of flutes has no upper limit, and the drum has been looked at with eight skill groups at most. With twelve projects or more the planes have not been looked at either; eleven have.
- The design's own words ("Experience", "Drag to turn") are English.
