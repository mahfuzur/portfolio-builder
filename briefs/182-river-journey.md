---
id: 182
slug: river-journey
name: River Journey
family: nature
origin: new
layout: column
navigation: scroll
motion: fluid
storytelling: bends
complexity: 2
compute: medium
---

# River Journey

## Direction

Water starts as a trickle between rocks at the top of the page, and the visitor follows it down to the sea. The opening screen is the spring: a small pool on a hillside drawn in soft map colours, the person's name set on the bank beside it, and one sentence about them where the stream first runs over stones. From there the river swings left, then right, down a single column, and every bend has a landing stage with one stage of the story on its inside bank. It grows as it goes. Side streams join, the channel broadens with each year of work, and the surface never stops moving. At the foot of the page it spreads into a delta and reaches open water.

## Visual identity

- **Palette:** land `#eef0e4`, river `#3d7ea6`, deep water `#1f4f6e`, bank green `#7d9b6a`, sand `#d8c7a0`, ink `#22302d`.
- **Typefaces:** Alegreya for reading text and the name, Alegreya Sans SC for place labels in spaced small capitals.
- **Texture and imagery:** drawn like a hand-tinted survey sheet: hachured banks, stippled sandbars, reeds as short pen strokes, tiny jetties and footbridges. Water is a shader or animated SVG strokes inside the river shape. No photographs.

## Layout and navigation

One column, 760px at most. The river's path is computed from the heights of the text blocks, so each block sits on the inside of its own bend, alternating sides, and the water takes up to two fifths of the width. The visitor scrolls, and that is all. On wide screens a thumbnail of the whole river at the right edge marks the current reach. On a 390px phone the river becomes a ribbon down the left edge with shallow bends, text runs in one column to its right, and tributaries enter from the screen edge.

## Signature interaction

Width is experience. At any point the channel is as wide as the years worked so far, so the visitor sees a career gather. A leaf dropped at the spring rides the current beside the text being read, turning in the eddies, and touching the water sends a ring downstream.

## Motion

Flow lines travel downstream all the time, quick in the narrow upper reach and slow where the river is broad, and scrolling adds to the current. Eddies curl behind rocks and jetties. The authored moment is a confluence: a tributary's paler water swirls into the main stream and takes a full screen to mix.

## Storytelling

The story runs oldest first, from source to sea, a bend at a time.

| Resume part | Appears as |
| :--- | :--- |
| About | The spring and its pool, with a paragraph on the bank |
| Experience | One bend per job, each with a landing stage named for the employer |
| Projects | Tributaries that join at the bend where they happened, labelled at the meeting |
| Skills | The delta: the river divides into channels, one per group, skills along each |
| Education | The upper reach, a fast narrow stream with a footbridge for each place of study |
| Contact | The sea: a harbour wall and a small lighthouse, with links on the quay |

## Any person's content

One job gives one long bend and a river that stays narrow but still arrives. Every job has its own bend up to ten; when there are many more, the oldest share bends two at a time. No projects means no tributaries. If education is missing the spring runs straight into the first bend, and without skills the river meets the sea through a single mouth. Long paragraphs lengthen their bend, because the path is drawn from the text. A long name wraps on the bank and never crosses the water. The map carries no photo. A right-to-left script swings the first bend the other way and aligns text right; non-Latin labels are set in a system face at regular weight.

## Accessibility and fallback

The drawing is decorative and hidden from screen readers, which get plain headings from source to sea. Keyboard users scroll normally and have skip links to every bend. When reduced motion is set, the water is flat colour with still flow lines and no leaf. At 390px the text column is never narrower than 250px. If the shader fails, the river is a plain blue shape.

## Not this

Not Trail Profile, an elevation line the visitor scrubs along sideways. Not Rock Strata, which digs downward with the newest layer on top; here the oldest is at the top and everything runs downhill. Not Contour Map, a sheet to pan across. No real river is named or traced, and the water is never reduced to a blue line beside a timeline.
