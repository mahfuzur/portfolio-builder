---
id: 008
slug: dream-doors
name: Dream Doors
family: art
origin: built
layout: scenes
navigation: scroll
motion: float
storytelling: doors
complexity: 3
compute: medium
---

# Dream Doors

## Direction

A teal sky with slow painted clouds hangs over an empty sand plain, and standing on that plain is a gap shaped like a human figure, cut out of the air, with a different sky inside it. Across the scene runs the name in a high-contrast serif with a single sentence under it. Ordinary rules are suspended, though each painting breaks just one: a ladder leans on a cloud, a clock's hands trail after your pointer, an envelope refolds itself into a bird. Scrolling walks you toward the gap until you pass through and stand in the next painting, which you had been watching in miniature all along. Over the length of the page the light travels from midday teal through peach dusk to navy night.

## Visual identity

- **Palette:** ink `#17163a` for text and silhouettes, cream `#fff3df` for clouds and text on dark, red `#e2391b` as the one accent in each scene, day sky `#72a9a7`, sand `#edc48b`, night `#0c0d31`.
- **Typefaces:** Bodoni Moda for the name and scene titles, Alegreya Sans for text.
- **Texture and imagery:** flat gouache shapes on graded skies. Clouds are layered soft blobs, shadows on the plain are long and clean, and objects are simple vector forms with one crisp highlight. Nothing is photographic.

## Layout and navigation

One fixed stage holds a sequence of full-screen tableaux. The next one is always present, small, inside an opening in the current one: a door, a window, a porthole, a keyhole. Navigation is ordinary scrolling and nothing else; a small menu jumps between scenes with a cross-fade so it never races through every door. On a 390px phone each scene has its own composition, with text at the top and the opening low and to the right, and a row of doors becomes a strip that slides sideways as the page scrolls.

## Signature interaction

Walking through an opening that has held the next scene from the start. Before stepping in, the visitor can stop and watch the world beyond going about its business at thumbnail size inside the frame. Each part of a life turns out to be visible from the one before it.

## Motion

Things hover. Clouds drift, objects bob a few pixels on slow separate rhythms, and whatever follows the pointer does so late and softly; nothing snaps or lands. The opening swells with the scroll. The authored moment is the first passage, when the figure-shaped outline widens past the edges of the screen and the sky inside it becomes the sky.

## Storytelling

Every part is behind a door.

| Resume part | Appears as |
| :--- | :--- |
| About | The figure-shaped gap, then a ladder up to a window in a cloud holding the reason for the work |
| Experience | A row of free-standing doors, each taller than the last, opened in turn by a small walker |
| Projects | A wall of windows, each looking into a room where one everyday object misbehaves |
| Skills | Three steps of a staircase, each with a labelled window of grouped skills |
| Education | The first and smallest door in the row |
| Contact | The night scene: two lit doors far apart with the links above them |

## Any person's content

There is one door per job. Six fit side by side on a wide screen, and with many more the row pans as it does on a phone. Behind each door and window sits one object from a kit of sixteen (clock, bird, fish, key, umbrella, teacup), chosen by a tag, otherwise by a hash of the title, never repeating until the kit runs out. Each object gets exactly one broken rule from five: it floats, is far too large, contains weather, throws the wrong shadow, or is made of sky. The window wall holds nine projects and lists the rest as text. The figure-shaped gap is a generic outline, identical for everyone, so no photo is involved. A long name breaks at its spaces and the gap moves aside. An empty section removes its scene, and the opening before it shows the one after. Right-to-left scripts reverse the door row and the walker; non-Latin text uses a Noto Serif face.

## Accessibility and fallback

The same markup stacked as ordinary sections is the fallback, used with reduced motion, without scripts and on very short screens. Screen readers get headed sections, with the floating objects hidden. Menu and links work from the keyboard, and focusing something in another scene cross-fades to it. At 390px nothing scrolls sideways unaided and targets are 44px.

## Not this

Worlds Within also holds scenes inside scenes, but reaches them by one unbroken zoom in scale through a single object. Sky Hours is a single sky dragged through a day. Random strangeness is the trap: one broken rule per scene, no more.
