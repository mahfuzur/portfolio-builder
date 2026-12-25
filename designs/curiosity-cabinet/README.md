# Curiosity Cabinet

A dark oak cabinet with a glass door, in a dim room. On its shelves stand small odd things in line and wash: a shell, a spool of thread, a ship in a bottle. Each is one job, project or piece of a life, with a handwritten label leaning in front of it. A beam of light drifts across the glass, and the visitor leans in, from the whole cabinet to a shelf to one object and its note. Full brief: [154-curiosity-cabinet](../../briefs/154-curiosity-cabinet.md).

The thirty objects are drawn in code. They have no maker, no brand and no famous original, and they say nothing about the entry they stand for. Which one an entry gets is worked out from its title, so the same person always has the same collection.

## What a visitor does

- **Leans in.** Choosing an object goes from the whole cabinet to its shelf, and choosing it again goes to the object, where its label is large and its note lies beside it. On the first zoom of a visit the beam swings over before the view moves, and stays on the chosen object.
- **Steps back** with the brass button, by clicking anything that is not an object, with Escape, or with the browser's back button, which goes back to the whole cabinet.
- **Moves the magnifier** (with a mouse, on a wide screen). It enlarges by half, and the object under it turns a few degrees and shows an edge or a mark the shelf view hides. An object at full zoom is turned as well, so nobody misses it for want of a mouse.

| | |
| :--- | :--- |
| Mouse wheel, trackpad | one turn is one step in, whichever way it is first turned; the other way steps back |
| Two fingers | spread to step in, pinch to step back |
| Dragging | moves along the shelves; at full zoom a swipe goes to the next object |
| Tab, arrow keys, Home, End | move through the objects, and the view goes along |
| Enter or Space, Escape | step in, step back |

An object at full zoom has its own address (`#work-2`, `#project-1`, `#contact`).

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Calling card, before a pressed fern | `basics.name`; `basics.label`, or the first sentence of `basics.summary`; `basics.location`. Its note is `basics.summary` | never; empty lines go |
| Beside the card | `extras.why`, `extras.how`, `extras.outside` with `interests`, `extras.next`: one object each | each when it is empty |
| Experience | `work`: employer, position and years on the label; `summary`, `highlights` and `url` on the note | there are no jobs |
| Projects | `projects`: name and years on the label; `description`, `highlights`, `keywords` and `url` on the note | there are none |
| On the side | `extras.sideProject` | there is none |
| Education | `education`: a rolled certificate with a ribbon for each course | there is none |
| Skills | `skills`: a rack of labelled vials for each group. Skills without keywords share racks, seven to each | there are none |
| Tags on the cabinet key | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

- An object with nothing more to tell than its label has no note, and stands in the middle of the screen.
- A section shows eighteen objects at most. The rest wait in a drawer under the glass, which opens as a list.
- A small collection gets a narrower cabinet, so that it stands nearer.
- No object is used twice until all thirty are out.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `side`, `education`, `skills`, `contact` | Which parts are in the cabinet. The order is fixed. Without `about` the card stays, with the name, line and place only. |
| `plates` | a text for any of the same names | The words engraved under the shelves. |
| `curios` | `{ "Entry title": "shell" }` | Gives an entry a drawing of your choice. The thirty names are in `names.js`. The titles of the objects beside the card work too ("Why I do this"). |
| `beam` | `true` or `false` | Without the beam the cabinet is evenly lit. |
| `magnifier` | `true` or `false` | The lens that follows a mouse. |
| `colors.room`, `oak`, `beam`, `paper`, `brass`, `ink` | a hex colour | Wall, wood, light, labels and notes, metal, writing. |

Values that are not valid are ignored.

Fonts: IM Fell English (labels, card) and Libre Caslon Text (notes), with Noto Serif for Greek, Cyrillic, Hebrew, Devanagari, Bengali and Chinese and Noto Naskh for Arabic, fetched only when needed. All under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** six objects to a shelf, the whole cabinet in one view. The note stands beside the object. The tags hang from the key in the door.
- **Tablet (820px):** four to a shelf in a tall cabinet, the whole of it in one view, the note under the object.
- **Phone (390px):** two to a shelf in a cabinet taller than the screen, which scrolls like any page until an object is tapped. The key is in the wooden front under the glass. No magnifier.

A cabinet that would have to shrink too far to fit a wide screen keeps its size and scrolls as well. The wheel then scrolls it, and clicking or pinching leans in.

## Light and text

Darkness lies on the drawings only. The card, the labels, the plates and the notes are above it, so the beam never dims them. The one exception is the writing on the vials, which is part of the drawing: it dims with it, and the same words are on the note. With reduced motion there is no beam, everything is lit, and the view cuts from step to step. Without scripts the page is a printed catalogue: every label and note in order, under its heading, with a small picture.

For a right-to-left name the shelves fill from the right.

## How it is built

`model.js` turns the résumé into a collection, `layout.js` puts it on shelves, `camera.js` moves the view and the light in one loop, `Cabinet.jsx` draws the furniture and labels, `curios.jsx` and `fittings.jsx` the objects, `pen.jsx` the pen and brush. `index.jsx` listens to the visitor.

## Not done yet

- The side that turning shows is a drawn edge or a small mark, not a second drawing of the whole object.
- The labels are small in the whole view but not illegible there, on purpose: the words are real text, and a sharp eye may read them.
- The table in the brief gives experience, projects and skills a shelf and does not place the side project or education. They share the fourth shelf.
- The words the design adds itself ("Why I do this", "Step back", "4 more") are in English. The plates can be changed in the settings.
- Japanese and Korean use the Chinese face or the visitor's own serif.
- Looked at only in Chrome.
