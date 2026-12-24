---
id: 136
slug: circuit-board
name: Circuit Board
family: science
origin: new
layout: canvas
navigation: hover
motion: lightsweep
storytelling: components
complexity: 3
compute: medium
---

# Circuit Board

## Direction

Seen from directly above, a green circuit board covers more than the screen. Copper traces cross it in straight runs and forty-five degree bends, white printed legends name each part, and there is a mounting hole in every corner. The largest chip sits in the middle, and the white legend beside it is the person's name with one sentence about them. Every other part is something from their working life. Chips along a shared bus are jobs, boxed modules are projects, and rows of tiny parts are skills. What makes the board worth exploring is that it is wired truthfully: a trace runs between a skill and a job only if that job used that skill. Rest the pointer on any part and a pulse of light travels out along its traces to everything it connects to.

## Visual identity

- **Palette:** solder mask green `#1f5b3a`, under-layer green `#133d27`, copper and gold `#d9a441`, printed legend white `#eef2e6`, pulse light `#b8ff6a`, indicator lamp `#ff6b4a`.
- **Typefaces:** Share Tech Mono for the printed legends and part codes. Hanken Grotesk for the reference cards.
- **Texture and imagery:** flat vector chips, pads and vias. Upper-layer traces are bright; under-layer traces show dimly through the green. Legends are plain words such as "night shifts" or "budgeting", never part values.

## Layout and navigation

The board is a plane roughly two screens each way, with a small outline in one corner showing the visible part. Hovering is the main act: a part lights, its traces carry a pulse outward, and a reference card for it docks at the side. Hovering along a trace runs the light ahead of the pointer to the next part and names both ends. Dragging or arrow keys pan. On a 390px phone a tap stands in for hover, the board pans under one finger, and the card rises from the bottom.

## Signature interaction

The copper can be followed. Starting from one skill, the visitor can trace to each job that used it and on to the projects in those jobs, with the light arriving a moment before they do. Parts with a great many traces stand out as the ones the board depends on.

## Motion

A pulse is a short bright segment that travels a trace at constant speed and ends by lighting the outline of the part it reaches, which then fades over half a second. The authored moment is power-on: at load, light enters at the supply corner, runs the main bus once and switches on the lamp beside the central chip. After that the board is dark until touched.

## Storytelling

Kinds of component stand for kinds of entry, and the routing between them is the story.

| Resume part | Appears as |
| :--- | :--- |
| About | the central chip with the name printed beside it and the person's paragraph on its card |
| Experience | large chips along the main bus, one per job, with a pin for each responsibility |
| Projects | boxed modules wired to the chip of the job they belonged to |
| Skills | banks of small parts inside printed outlines, one bank per skill group |
| Education | the power supply corner, where each qualification is one large part beside the inlet |
| Contact | the gold edge connector along the bottom, one finger per link |

## Any person's content

A chip has four to sixteen pins, one per point, and when a job has many more the card carries them. Fifteen jobs form two bus rows. A bank holds twelve skills and banks are added as needed, so the board grows. A skill that the person has not tied to any job sits in a "spares" bank with no traces, because no link is ever invented. With no projects there are no modules; a missing education section leaves a bare supply connector. In place of a photo, the central chip is marked with initials. A long name wraps at sixteen characters over three legend lines. The whole board is mirrored for right-to-left scripts, and non-Latin legends use a fallback face.

## Accessibility and fallback

Parts are buttons in a sensible order, and keyboard focus behaves like hover. Screen readers hear each part with a "connected to" list, the same information the traces draw. With reduced motion nothing travels: connected traces and parts simply switch to their bright state. Even the smallest parts have 44px touch targets at 390px. Without canvas the board prints as grouped lists.

## Not this

Not Node Graph, where nodes float on springs and can be dragged: here every route is fixed. Not Transit Map, whose coloured lines are strands of a career, and not Skill Tree, which unlocks outward from a root. It must never be circuit wallpaper behind an ordinary page, and its labels must make sense to someone who has never held a soldering iron.
