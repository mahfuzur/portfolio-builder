---
id: 091
slug: neon-megacity
name: Neon Megacity
family: game
origin: draft
layout: depth
navigation: scroll
motion: glitch
storytelling: streets
complexity: 3
compute: medium
---

# Neon Megacity

## Direction

Rain, and a great deal of light. The page is a descent down the face of one tower in a future city at night, from the rooftop to the pavement. Layers are stacked in depth: a far skyline in haze, middle towers hung with signs, cables and falling rain close to the glass, and in front of everything the signs that carry the text. Hard magenta and yellow light reflects in wet surfaces. On the roof a large tube sign spells the person's name, with one sentence on a smaller board beneath it. Scrolling lowers the view level by level, past a skybridge, an arcade, a market and the old streets at the bottom. At each level the signal breaks up for an instant, as though the feed had slipped.

## Visual identity

- **Palette:** night `#0a0714`, magenta `#ff2e88`, yellow `#ffd319`, wet blue `#1b2a4a`, sign text `#e6f7ff`, violet haze `#6a3fa0`.
- **Typefaces:** Chakra Petch for signs and level names; Exo 2 for reading text on the boards.
- **Texture and imagery:** towers are dark flat silhouettes with lit window grids, rain is drawn on a canvas, reflections are blurred copies of the signs. Signs are written only in the person's own language: no borrowed scripts as decoration, no brand parodies, nothing lifted from any film or game city.

## Layout and navigation

Four depth layers move at different rates as the page scrolls, and the nearest carries the content as signs bolted to the tower: a level name in tube lettering, then stacked signboards, one per item. A level counter on the left edge shows the current storey. Scrolling is the only control needed; clicking a level on the counter jumps there. On a 390px phone there are three layers, signboards run the full width, and rain density is halved.

## Signature interaction

Signs that come on. As a level arrives, its tube lettering strikes: one letter stutters, the rest catch, and the signboards beneath light in order, each throwing its colour onto the wet wall beside it. A visitor reads by the light of the thing they are reading.

## Motion

Glitch marks every change of level: for about 120 milliseconds the picture splits into horizontal slices that slip sideways, colour fringes part and rejoin, and then all is steady. It happens once per level, never loops, and stays under three flashes a second. Rain falls constantly. The authored moment is the rooftop sign striking up over the name.

## Storytelling

Going down the tower, each street level holds one part.

| Resume part | Appears as |
| :--- | :--- |
| About | The rooftop: the name sign and a long board with the person's own account |
| Experience | The skybridge level: a vertical run of signboards, one per job, newest highest |
| Projects | The arcade level: shopfront signs, one per project, each a different shape |
| Skills | The market level: rows of small hanging signs grouped by stall |
| Education | The old streets at ground level: worn painted signs over older doors |
| Contact | A call box on the pavement, lit yellow, holding the links |

## Any person's content

Levels exist only for sections supplied; a missing one is skipped and the descent is shorter. The skybridge shows eight signboards and then a "lower floors" sign that unfolds the rest, so many jobs, fifteen or twenty, do not make the tower endless. No photo is used; holograms are abstract shapes. A long name is set on two tube lines, and long text sits on plain dark boards, not in tubes, at 17px. Right-to-left scripts mirror the tower to the right edge, and non-Latin signs keep the glow but use a matching Noto face.

## Accessibility and fallback

Reduced motion removes glitches, rain and layer movement, leaving a still scene with lit signs. All text boards meet 7 to 1 contrast; magenta and yellow are kept for lettering of 32px and up. The level counter is a keyboard-reachable list of links. Screen readers get ordinary headings and paragraphs, with decorative layers hidden. At 390px nothing scrolls sideways. Without scripts the signs are a styled, readable page.

## Not this

Three neighbours share the night. Neon Grid is a calm navy interface with one cyan accent and modules that glow on hover. Neon Signs is a flat brick wall where tube signs flicker on under the pointer. Ocean Depths is the same downward scroll through layers, but natural and slow. This one is a built, wet city with a broken signal, and it must not copy a known film or game city or flash enough to harm.
