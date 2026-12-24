---
id: 151
slug: isometric-apartment
name: Isometric Apartment
family: place
origin: new
layout: scene3d
navigation: open
motion: bounce
storytelling: objects
complexity: 3
compute: medium
---

# Isometric Apartment

## Direction

A one-room flat with two walls sliced away sits on a pale table like an architect's model, seen from the front corner in true isometric projection. It is mid-morning: a block of sun lies across the floorboards and every piece of furniture is a few flat-shaded boxes with rounded edges. Above the model the person's name is set large, with one sentence about them under it, and the same name is on the small plate beside the front door. Nothing scrolls. The visitor picks a thing in the room, the desk or the bookshelf or the kettle, and it hops, then a card opens right beside it with that part of the person's life. The room is tidy but lived in: a mug, a coat, a leaning plant.

## Visual identity

- **Palette:** table ground `#f3ede2`, wall plaster `#fbf8f1`, floorboard honey `#e2b877`, sofa teal `#2f8f8a`, accent coral `#ef6f5a`, text and outlines `#2a2630`.
- **Typefaces:** Lexend for the name and card headings, Figtree for card text and labels.
- **Texture and imagery:** low-polygon meshes with flat shading and one soft contact shadow under each object. No textures or outlines; edges come from three fixed light values. Picture frames hold abstract shapes, never faces.

## Layout and navigation

One real-time 3D scene under an orthographic camera fills the viewport. Dragging turns the room up to twenty degrees and it springs back. Six furniture groups are the sections, each with a small floating label. Clicking one opens its card in place, anchored to the object with a short leader line, and the other objects dim. On a 390px phone the model sits in the top half at a fixed angle, the card opens as a sheet over the bottom half, and a row of six text buttons under the model does the same job as tapping the furniture.

## Signature interaction

Opening the bookshelf. Each project is one object on a shelf: a box, a jar, a small model. Tap one and it jumps forward off the shelf, turns once, and its story opens beside it. Put it back and it lands with a wobble, the way a guest handles things in a host's room.

## Motion

Everything that is chosen bounces: a squash, a hop of about a third of its height, two settling wobbles, 500ms in all. The authored moment is arrival, when the furniture drops into the empty room piece by piece, rug first and plant last, each landing with its own bounce. After that the room is still.

## Storytelling

Each resume part is a piece of furniture, and each item is an object resting on it.

| Resume part | Appears as |
| :--- | :--- |
| About | the armchair and reading lamp by the window, opening a short note |
| Experience | the desk, with one notebook in the stack for every job, newest on top |
| Projects | the bookshelf, one object per project across three shelves |
| Skills | the kitchen counter, a jar for each skill group with its contents listed on the card |
| Education | framed certificates on the back wall, one frame per course or degree |
| Contact | the hall table by the front door, with a phone and a letter tray |

## Any person's content

The desk stack shows eight notebooks; with many more jobs the older ones go into a desk drawer labelled "earlier", which opens as a plain list. The bookshelf holds twelve objects, a second bookcase appears for up to twenty-four, and the rest sit in a lidded box on the floor. Furniture for an empty or missing section is not built, and the room closes the gap with a rug or a window. No photo is used anywhere. A long name wraps to two lines above the model while the door plate shows initials only. Long paragraphs scroll inside the card. For right-to-left scripts the whole room is mirrored so cards open on the opposite side, and non-Latin text uses the matching Noto face.

## Accessibility and fallback

With reduced motion nothing hops or drops; objects highlight with a coral outline and cards appear at once. The six sections are real buttons in reading order, so the keyboard moves through them with Tab, Enter opens a card and Escape closes it. Screen readers get ordinary headings with every card's text, and the canvas is marked decorative. On a 390px phone targets are 44px. If 3D graphics fail, a flat drawing of the room sits above the six cards.

## Not this

Not Island Realm, where a figure walks a path outdoors and the camera travels; here the camera stays put and nothing is walked. Not Brick Build, where models are put together from studded parts, and not Phone Home Screen, where icons zoom to fill the display. It must never become a game with a character to steer.
