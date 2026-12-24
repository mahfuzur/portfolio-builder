---
id: 191
slug: flow-field
name: Flow Field
family: spatial
origin: draft
layout: onescreen
navigation: light
motion: particle
storytelling: currents
complexity: 3
compute: heavy
---

# Flow Field

## Direction

The screen looks almost empty: a near-black field, the person's name in quiet serif type at the centre, one sentence under it, and a faint grain that turns out to be moving. Several thousand fine particles are following currents that cannot be seen directly, the way dust shows the shape of a draught. The pointer is a small warm light. Wherever it goes, the particles inside its pool shine, streak and lean a little toward it, so sweeping the light about is how a visitor finds out which way everything flows. Six section names lie near the edges, dim. Hold the light on one for a moment and the whole current reorganises into a new pattern while that section's words brighten in the middle. Nothing scrolls.

## Visual identity

- **Palette:** ground `#0c0e12`, text `#e6e2d8`, unlit particles `#3b4252`, warm lit particles `#f3d9a4`, cool lit particles `#8fc7d9`, edge words `#8d93a1`.
- **Typefaces:** Instrument Serif for the name and section headings, Instrument Sans for entries and edge words.
- **Texture and imagery:** particles are one-pixel points with short fading trails, drawn on a canvas behind the type. The light is a soft radial pool about 180px across with no visible lamp. There is no other imagery, and no lines are drawn except by the particles.

## Layout and navigation

A single fixed screen. Text sits in a centred block on a 34rem measure and scrolls inside itself when long. Section names stand three to the left and three to the right. The pointer is the light and the only tool: resting it on a name for 600ms wakes that section, and moving it across the field shows the current there. On a 390px phone the finger is the light, the names form two rows of three along the bottom, and a tap wakes one at once.

## Signature interaction

Lighting a current to read its shape. In Experience the flow runs in lanes, and a lane lit by the pointer prints the job it stands for along its length. The visitor senses how a section is built, several parallel things or one thing rising, before reading a word of it.

## Motion

Six thousand particles on a wide screen and fifteen hundred on a phone take their speed and heading from a field. When a section wakes, the field blends to the new one over a second and a half, so streams bend into their new course instead of jumping. The authored moment is the opening: scattered points gather into a slow swirl around the name.

## Storytelling

Each section is a pattern of flow with its words in the calm centre.

| Resume part | Appears as |
| :--- | :--- |
| About | A slow swirl circling the name, with a paragraph in the still middle |
| Experience | Parallel lanes crossing the screen, one per job, newest uppermost |
| Projects | Separate whirlpools, one per project, each naming itself when lit |
| Skills | A fan spreading from one source at the bottom, a branch per skill group |
| Education | A single rising column, like warm air, beside places and years |
| Contact | Everything draining toward one point, where the links are set |

## Any person's content

The field has room for seven lanes. With many jobs the oldest share one lane marked "earlier", and the text block lists them all. Whirlpools stop at eight. A missing section has no name at the edge, and the remaining names respace. The calm area in every pattern is measured from the text box, so a long name or a long paragraph gets a wider clearing. A photo would have nowhere to sit. Lanes flow the other way for right-to-left scripts, and the edge names swap sides. Non-Latin text sets in system faces without affecting the particles.

## Accessibility and fallback

Section text is always at full contrast and never depends on the light; edge names are dim but pass 4.5 to 1. They are buttons, so keyboard focus carries the light to a name and wakes it. Screen readers get headed sections in order. With reduced motion the particles are replaced by still streamlines, drawn once per section, that the light brightens. At 390px the names are 48px tall. Without canvas the page is quiet type on a dark ground.

## Not this

Not Lantern House, where a lamp warms the rooms of a house one scene at a time. Not Particle Tracks, a still detector image whose trails open when clicked. Not Gravity Room, in which words have weight and fall. The failure to avoid is a screensaver behind a normal page: the currents carry the structure of the content.
