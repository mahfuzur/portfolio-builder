---
id: 178
slug: neon-signs
name: Neon Signs
family: craft
origin: new
layout: collage
navigation: hover
motion: flicker
storytelling: signs
complexity: 2
compute: medium
---

# Neon Signs

## Direction

It is late, the street is empty, and a brick wall is crowded with glass-tube signs collected from different decades. They overlap at odd angles: an arrow, a star, an open hand, a book, the word "write", each bent from one continuous tube with black-painted gaps and wire running to a transformer box. All but one are switched off, so the tubes read as grey glass against dark brick. The lit one, near the middle, is the person's name in looping pink script, and its glow falls on a line of sign-painter's lettering that gives a single sentence about them. Bring the pointer near any other sign and it stutters, catches and burns steadily, and in its light a painted notice on the bricks beside it becomes readable.

## Visual identity

- **Palette:** brick `#2a1a1c`, mortar `#3d2a2b`, pink tube `#ff4f9a`, cyan tube `#3fe0e8`, amber tube `#ffb347`, painted lettering `#efe6d8`.
- **Typefaces:** Sacramento for the name sign, Tilt Neon for the words on other signs, Barlow Semi Condensed for the painted notices.
- **Texture and imagery:** bricks are an SVG pattern with uneven mortar and a few chipped corners. Tubes are stroked paths with a white core, a coloured halo from stacked blurs, and small clips and end caps drawn in. Unlit tubes keep their shape in dull grey. No photographs.

## Layout and navigation

The wall is a collage: the name and six signs of different sizes, rotated up to eight degrees, some overlapping, each with a painted notice panel tucked beside or under it. Hovering a sign lights it and its notice; moving to another puts the first out after a second. Clicking pins a sign on. On a 390px phone the wall becomes tall, signs alternate left and right down the bricks, and since there is no hover a tap lights a sign and the previous one goes dark.

## Signature interaction

Switching on. A sign approached by the pointer does what a cold tube does: two or three false starts, a buzz, then steady colour that spills onto the brick and reveals lettering that was too dark to read. The visitor learns the person by lighting the wall one sign at a time, and can pin several to compare.

## Motion

Flicker only. Striking takes about 500ms of irregular on and off states, never a smooth fade, and going out is a single drop with a faint afterglow. One letter of the name sign fails for an instant every twenty seconds or so; that is the authored moment. Nothing slides or scales.

## Storytelling

Each section is a sign and the notice it lights.

| Resume part | Appears as |
| :--- | :--- |
| About | The name sign itself; pinned, it lights a longer painted paragraph below |
| Experience | An amber arrow pointing along a painted list of jobs, newest nearest the arrowhead |
| Projects | A cyan star above small painted panels, one per project, each lit in turn |
| Skills | An open hand in pink over words painted in three short columns |
| Education | A book outline in amber beside the school, course and years |
| Contact | A cyan "write" sign whose notice holds the links, lit by default on phones |

## Any person's content

The collage is built from the sections supplied, so a missing section leaves no dead sign, and the others spread to fill the bricks. No photo appears anywhere. A long name breaks into two script lines and the tube is re-bent to fit, scaling down below 600px. The Experience notice paints seven jobs; when there are many more, a small "earlier" tube under the arrow lights the rest. Long paragraphs make a notice taller, never wider than 38 characters. Projects are capped at six panels with the same overflow sign. For right-to-left and non-Latin scripts the name is drawn as a glowing outline of a system face, since tube fonts cover few alphabets, and notices align right.

## Accessibility and fallback

Every sign is a button, so keyboard focus lights it exactly as hover does and Enter pins it. Notices are real text, present in the page and readable by screen readers even while visually dark; contrast when lit is above 7 to 1. With reduced motion a sign goes straight to steady light with no stutter, and the name never drops a letter. At 390px each sign is at least 56px tall. If blurs are unsupported the tubes show as flat colour.

## Not this

Not Cinema Marquee, which spells the name in rows of bulbs above posters that are clicked open. Not Night Skyline, where windows light floor by floor along a horizontal strip. Not Lantern House, where the pointer carries the light; here the lights are fixed and the pointer only switches them. It must never become a nightclub flyer or a wall of glowing slogans.
