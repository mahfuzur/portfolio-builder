---
id: 188
slug: moon-phases
name: Moon Phases
family: nature
origin: new
layout: strip
navigation: scrub
motion: lightsweep
storytelling: phases
complexity: 2
compute: light
---

# Moon Phases

## Direction

Eight moons hang in a level row across a night sky, from the dark new moon at one end through crescent, half and full, then down again to a thin sliver at the other. Above the row, in pale lettering, is the person's name and one sentence about them. A small ring rests on the first moon. Slide that ring along the band and a month passes: inside it the edge between light and shadow travels across the disc, crater rims catch the low light along that edge, and the text under the row changes to the stage of work belonging to that phase. Beginnings sit in the dark of the new moon, the main body of work arrives as the light grows, and the cycle closes by pointing at what comes next.

## Visual identity

- **Palette:** sky `#0b1020`, lit moon `#e9e4d4`, shadowed moon `#2a3046`, text `#d9dce6`, pale gold accent `#d8b86a`, quiet labels `#7f88a3`.
- **Typefaces:** Italiana for the name and phase names, Manrope for chapter text.
- **Texture and imagery:** each disc is drawn on canvas from an invented height map of craters and dark plains, lit from one side, and is not a copy of the real surface. Stars are a sparse field of single pixels. The ring is a 2px gold circle.

## Layout and navigation

The page is one horizontal band: eight moons across the middle third of the screen, the name above and a 36rem column of chapter text below. The visitor drags the ring along the band, and on release it settles on the nearest phase; clicking a moon sends it there. On a 390px phone three moons are visible at a time and the band itself is dragged under a ring fixed at the centre, with the text beneath.

## Signature interaction

Watching the shadow edge move under your own hand. Between two phases the moon in the ring shows every state in between, and surface detail is richest at the half phases, when shadows are longest. A wash of moonlight on the page strengthens toward the full moon and fades after it.

## Motion

Light sweeps. The lit edge crosses the disc as the ring travels, and a glint runs along each crater rim just as the edge reaches it. The other seven moons hold still. The authored moment is on load: the far limb of the new moon catches light for one second, then goes dark again.

## Storytelling

Six resume parts are spread over eight phases.

| Resume part | Appears as |
| :--- | :--- |
| About | New moon: a dark disc with a faint outline, and a paragraph on where it began |
| Experience | First quarter and waxing gibbous: earlier jobs, then recent ones |
| Projects | Full moon: the work in full light, one entry per project |
| Skills | Waning gibbous: what is carried forward, in grouped lists |
| Education | Waxing crescent: places of study and years |
| Contact | Waning crescent: the last sliver before the next cycle, with the links |

## Any person's content

Jobs are split at their midpoint between the two waxing phases; with one job the second of those is dimmed. Each phase lists five entries, and when there are many, the rest follow under "show all". The last quarter is for extras such as awards, writing or volunteering. A phase with nothing in it is still drawn, since a cycle cannot skip, but an empty one is dimmed and the ring glides past. A long name wraps to two lines above the band. The only portrait here is the moon's, so no photo is asked for. Set in a right-to-left script, the row runs the other way and the lit side is mirrored, as the moon is seen from the southern half of the world. Non-Latin text uses system faces.

## Accessibility and fallback

The band is a slider that reads out its position, phase and chapter, and the keyboard arrows move it one phase. Chapters are headed sections in order for screen readers. Under reduced motion phases change by cross-fade with no sweep or glint. At 390px each moon is a 96px target. Text contrast is fixed and never follows the moonlight. Without canvas, eight plain circles with CSS shadows stand in.

## Not this

Sky Hours drags the sun through one day across full-screen skies with drifting cloud, where this is a single band and a month. Orbital System has planets circling a star, entered by zooming. Editing Timeline puts a playhead over tracks of clips. It must never drift into horoscopes, and never use a photograph of the moon.
