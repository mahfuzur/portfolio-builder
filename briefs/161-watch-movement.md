---
id: 161
slug: watch-movement
name: Watch Movement
family: machine
origin: new
layout: radial
navigation: scroll
motion: mechanical
storytelling: complications
complexity: 3
compute: medium
---

# Watch Movement

## Direction

Turn a mechanical watch over and look through the glass back: brass wheels meshing under striped steel bridges, ruby jewels at each pivot, a balance wheel swinging to and fro, blued screws holding it all down. That circle, drawn large on a watchmaker's pale bench mat, is the site. Engraved round the case rim, where a maker's name would go, is the person's name, and a line engraved on the largest bridge says one thing about them. The movement only runs when the visitor scrolls, as if their finger were winding the crown. Wheels turn in true ratio, and with each stretch of scroll the whole mechanism rotates to bring a different complication under a fixed pointer at the top. A watchmaker calls any function beyond telling the time a complication, and here each one is part of a life.

## Visual identity

- **Palette:** bench mat `#e8e4d6`, brass `#c7a252`, rhodium steel `#bfc5ca`, main plate dark `#24262b`, jewel ruby `#b0133a`, blued screw `#2a4d9e`.
- **Typefaces:** Cinzel for engraved capitals on the rim and bridges, EB Garamond for the notes beside the watch.
- **Texture and imagery:** gears are generated SVG with real tooth counts. Bridges carry parallel stripes at a fixed angle, plates a pattern of small overlapping circles, and metal edges one thin bevel highlight.

## Layout and navigation

The movement is one circle pinned in view, 70 percent of the viewport height, and the page scrolls behind it in six equal stretches. A steel pointer sits at twelve o'clock; whatever lies under it is the open section, and its text appears on a card to the right. Six small engraved marks outside the case show progress and can be clicked. On a 390px phone the circle fills the width at the top of the screen and the card takes the lower half.

## Signature interaction

Winding. Scroll slowly and the balance swings faster while the train creeps; scroll hard and the ratchet clicks over and the movement turns a full sixth. Stop mid-way and the click spring pulls it back to the nearest complication, so the pointer always rests on something readable.

## Motion

Every moving part is driven by a single scroll value through fixed gear ratios: the escape wheel advances tooth by tooth, the barrel barely turns, levers rock and drop. Nothing eases softly; parts start, mesh and stop. The authored moment is the first wind, when a still mechanism takes its first tick and the balance begins to swing.

## Storytelling

Six complications sit round the movement, each a working part.

| Resume part | Appears as |
| :--- | :--- |
| About | the balance wheel, the steady beat of the piece, with a short note |
| Experience | the calendar ring, its rim marked in years with one engraved sector per job |
| Projects | the chronograph wheel, one tooth per project around a small column wheel |
| Skills | the jewels, each ruby a skill, grouped by the bridge they are set in |
| Education | the mainspring barrel, where the stored power comes from, listing each course |
| Contact | the crown and the serial line on the rim, which opens the person's links |

## Any person's content

Calendar sectors are sized by years, so one job fills the ring and fifteen become thin sectors that widen under the pointer. The chronograph wheel carries thirty teeth; with many more projects a second wheel is added on the same arbor. Jewels stop at twenty-one, and further skills are listed on the card under their bridge. A complication whose section is empty or missing is replaced by a plain bridge and the scroll shortens by one stretch. No photo is needed. A long name is engraved in smaller capitals and may run right round the rim, long notes scroll in the card, and right-to-left scripts move the card to the left and turn the movement anticlockwise. Non-Latin names are set beside the case in Noto Serif, not on the rim.

## Accessibility and fallback

With reduced motion the wheels do not turn; the movement is redrawn in its new position at each section. The page is ordinary scrolling content, so the keyboard moves through it with arrow and Page keys, and the six rim marks are focusable buttons. Screen readers read six headed sections and skip the mechanism. At 390px text is 16px or larger and the rim marks are 44px targets. Without scripts a still drawing of the movement heads the text.

## Not this

Not Cockpit Gauges, separate dials switched on in sets; this is one connected mechanism. Not Music Box, where a crank feeds a punched strip past a comb, and not Tree Rings, a trunk read by zooming. It must never show a watch face or the time of day.
