---
id: 041
slug: assembly-manual
name: Assembly Manual
family: paper
origin: new
layout: column
navigation: arrows
motion: mechanical
storytelling: steps
complexity: 3
compute: light
---

# Assembly Manual

## Direction

Everything here is explained the way flat-pack furniture is: in line drawings, with as few words as possible. The cover shows a finished shelving unit in black outline, and above it the person's name is set as the product name in heavy capitals, with one human sentence beneath. A simple round-headed figure stands beside the unit, looking pleased. Open the booklet and there is a parts list and then the steps. Each step is a framed panel with a large numeral and an exploded view: a new part hangs in the air, and dashed lines show where it goes. One job adds one module to the unit. By the last step the shelves are built and full, and so is the account of the person.

## Visual identity

- **Palette:** paper `#fbfbf8`, line black `#161616`, panel tint `#e9e8e3`, active-part orange `#e4572e`, mid grey `#8a8a85`, tick green `#2e8b57`.
- **Typefaces:** Archivo Black for the name and step numerals; Atkinson Hyperlegible for captions; DM Mono for part letters and counts.
- **Texture and imagery:** isometric drawings at a fixed 30 degree angle in two stroke weights. The part being added is filled orange; parts already placed are white. The figure is built from a circle and four capsules and belongs to this design alone.

## Layout and navigation

A single column of panels, 640px wide, in booklet order: cover, Before You Begin, parts list, the numbered steps, the finished unit, back cover. Arrow keys are the way through. Down or Right brings the next panel to the centre and runs its assembly; Up or Left goes back and takes the part off again. Two large arrow buttons sit at the bottom of the screen for pointer and touch. On a 390px phone the column is the screen, drawings scale to 358px and the arrow buttons are 56px.

## Signature interaction

Stepping backwards. Press Up and the last part slides back out along its dashed lines and hangs in the air again, leaving the unit one module shorter. A visitor can take the whole career apart and rebuild it, and sees which step each skill first appears in, because its letter is ringed the first time it is used.

## Motion

Parts travel along their dashed axes at constant speed and stop without easing, 500ms a part. Then a fitting turns: a screw makes three quarter-turns with a pause between. The authored moment is the cam lock in step one, shown enlarged in the inset circle, rotating half a turn and clicking home.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The cover, and Before You Begin: paired pictograms of how the person does and does not work |
| Experience | One numbered step per job, oldest first, each adding a module; the caption gives role, place and years |
| Projects | Inset detail circles inside the step they belong to, or an "optional accessory" step of their own |
| Skills | The parts list: each fitting stands for a skill, lettered, with the number of steps that use it |
| Education | Step one, the base everything else is fixed to, with the qualification named in its caption |
| Contact | The back cover: "Part missing?", the figure holding a telephone, and the person's links |

## Any person's content

Each job is a step, up to twelve. A person with many jobs, fifteen or twenty, has the earliest combined into one "pre-assembled" step that shows a block already built and lists what is in it. A missing section drops its panel: no projects, no inset circles and no accessory steps. Captions run to three lines, then a "more" link opens the rest. Long names are set on up to three lines on the cover. No photo is needed, since the figure is nobody in particular. Right-to-left scripts mirror the drawings and the direction of travel, and step numerals use the script's own digits.

## Accessibility and fallback

Every panel is a section with a heading such as "Step 4" and its caption as text; each drawing carries a one-sentence description for screen readers. The keyboard is the primary input, and the two on-screen arrows are real buttons. Reduced motion: each panel shows its finished state with the new part already in place. At 390px captions are 16px. If scripts fail, all panels are shown in order with parts placed.

## Not this

Not Blueprint, one large sheet of scaled drawings explored by zooming; this is a sequence that builds a single object. Not Brick Build, where the visitor snaps studded bricks together in three dimensions. Not Slide Deck, which also advances by arrow keys but shows an idea per slide. It must never borrow the figure, colours or page style of any real furniture maker.
