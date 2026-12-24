---
id: 189
slug: turning-object
name: Turning Object
family: spatial
origin: draft
layout: scene3d
navigation: dragobj
motion: morph
storytelling: facets
complexity: 3
compute: heavy
---

# Turning Object

## Direction

Nothing is on screen except a pale empty space, a soft shadow, and one object the size of a held stone floating above it. It is matte terracotta, smooth as a pebble on the side facing the visitor, and the person's name is cut shallowly into that face, with one sentence set in the space below. The object is the navigation. Take hold of it and drag, and it turns with some weight, and as another side comes round the whole form changes: the pebble grows terraces, or breaks into crystal planes, or opens into a ring. Each side is a section of the resume, shaped to suit what it holds. There are exactly as many sides as the person has sections, and no menu anywhere.

## Visual identity

- **Palette:** space `#e9e6e1`, terracotta `#c96f4a`, shaded terracotta `#7d3f2a`, ink `#1e1c1a`, highlight `#f7f3ee`, cobalt for links and focus `#2c4bd8`.
- **Typefaces:** Sora for titles cut into the object and for headings, Azeret Mono for small labels and dates.
- **Texture and imagery:** one mesh, shaded as unglazed fired clay with a fine speckle and a key light from the upper left. The ground is implied only by a blurred contact shadow. No other imagery.

## Layout and navigation

A real-time 3D scene with a fixed camera and the object at its centre. Dragging the object sideways turns it about a vertical axis and it comes to rest on the nearest side; dragging up or down tilts it by twenty degrees at most and it springs back. The title of the facing side is cut into the form, and its text sits in a column at lower left. On a 390px phone the object takes the upper half, a swipe on it turns it, and the text runs below.

## Signature interaction

Finding the in-between shapes. The form depends on the angle, so halfway between two sides it is half pebble and half staircase, and the visitor can hold it there. The shape answers a question before the words do: a tall terraced side means a long run of jobs.

## Motion

Vertices blend from one section's shape to the next as the angle changes, and the object settles over 500ms with a slight overshoot while its shadow changes outline with it. The authored moment is the start: a plain sphere makes a quarter turn and flattens into the pebble that carries the name.

## Storytelling

Every section is a side, and every side has a form.

| Resume part | Appears as |
| :--- | :--- |
| About | A smooth pebble with the name cut in; a paragraph in the column |
| Experience | A terraced form, one step per job, the newest step at the top |
| Projects | A cluster of crystal planes, one plane per project, each selectable |
| Skills | A fluted drum, one flute per skill group, words listed beside it |
| Education | A plain block on a plinth, with places and years in the column |
| Contact | An open ring; links sit in the column, the main one framed by the ring's hole |

## Any person's content

Sides are counted from the content: five sections turn in steps of 72 degrees, two make a front and a back, and a missing section is simply not a side. The terraces take eight steps; with many jobs the oldest merge into one broad base step named "earlier" while the column lists them all. The crystal takes twelve planes. Long paragraphs scroll in the column, never on the object. The face fits two lines of eighteen characters, so a long name moves to the column and the face carries initials. The object replaces a portrait, so no photo is asked for. For right-to-left scripts the column moves to the lower right and the drag direction for "next" reverses. Non-Latin lettering is rendered onto the face from a system font.

## Accessibility and fallback

The column is real text and a live region. The left and right keyboard arrows turn one side at a time, and pressing Tab reveals a plain row of section buttons. Screen readers get headed sections and never need the object. With reduced motion sides change by a cut. The swipe area on a 390px phone is the full width. Without WebGL a flat drawing of the pebble heads an ordinary page.

## Not this

Not Molecule Model, a ball-and-stick structure of many atoms that is turned but never changes shape. Not Flip Card, a flat card with printed faces. Not Floating Panels, where a camera travels among sheets. A spinning logo, a chrome blob or a product turntable would all be failures.
