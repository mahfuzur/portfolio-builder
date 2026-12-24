---
id: 126
slug: microscope
name: Microscope
family: science
origin: draft
layout: onescreen
navigation: zoom
motion: grow
storytelling: samples
complexity: 3
compute: medium
---

# Microscope

## Direction

The screen is black except for one bright disc: the view down an eyepiece onto a glass slide. Beside the disc, on the black, sit the person's name and a single sentence about them, set like the handwritten end label of the slide. Nothing scrolls. The visitor changes magnification through four objective steps, and each step goes further into the person: first the whole slide with one stained spot per part of the resume, then a colony where every cell is one job or project, then a single cell with its working parts, then one detail in full. What is under the lens is alive. Cells swell and divide until their number equals the number of things the person has listed, in the pink and violet of a stained tissue section.

## Visual identity

- **Palette:** surround `#0b0b0d`, lit field `#f3efe4`, eosin pink for cell bodies `#e58aa6`, violet for nuclei and titles `#5b4a9e`, teal stain for links `#2f8f8a`, note text on black `#d9d6cc`.
- **Typefaces:** Newsreader for the specimen notes. Barlow Condensed in capitals for objective markings, the reticle scale and section names.
- **Texture and imagery:** soft-edged cells drawn on canvas with a darker membrane and a nucleus, a faint colour fringe at the rim of the disc, a hairline crosshair with ticks. No photographs of tissue.

## Layout and navigation

On a wide screen the disc is centred at 80 percent of the viewport height. The name block sits to its left, a turret of four objective buttons below it, and a notes panel to its right carries the text for whatever lies under the crosshair. Wheel, pinch, the plus and minus keys or a turret button change power, always toward the pointer. Dragging slides the stage. On a 390px phone the name is at the top, the disc fills the width, the turret is a row of 48px buttons and the notes panel pages instead of scrolling.

## Signature interaction

The visitor centres a cell, goes up one objective, and that one cell becomes the whole field with its own smaller bodies inside, each labelled by a leader line. The count of living things always matches the count of real entries.

## Motion

Growth is the only movement. On arriving at a colony one cell swells, pinches in the middle and separates, and its daughters repeat this until there is one per entry, in about a second and a half. That first division is the authored moment. Changing objective eases the field larger from the crosshair. At rest the cells hold still.

## Storytelling

Each part of the resume is a sample mounted on the same slide, and each has its own cell shape.

| Resume part | Appears as |
| :--- | :--- |
| About | the slide's end label and a lone round cell whose note is the person's own paragraph |
| Experience | a colony of large cells, one per job, sized by years, with achievements as inner bodies |
| Projects | a second culture of rod-shaped cells, one per project, with the result in the nucleus note |
| Skills | clusters of small grains, one cluster per skill group, each grain labelled at high power |
| Education | a dry mount of angular crystals, one per qualification, with place and years |
| Contact | the paper label at the far end of the slide, reachable from a label button beside the turret |

## Any person's content

A colony shows twelve cells at most. With fifteen jobs the oldest share one cluster cell that divides again when entered, so many entries never crowd the field. One job is a single large cell and skips the division. A missing section leaves no spot on the slide and the others space out evenly. No photo is asked for: the slide label carries the name. Beside the disc a long name wraps and scales down, and long paragraphs page inside the notes panel. For right-to-left scripts the panel and name block swap sides and the leader lines flip.

## Accessibility and fallback

A full nested outline exists in the page for screen readers, and turret buttons are named by what they show. From the keyboard, plus and minus change power, arrows step to the next cell, Enter goes in and Escape comes back out. With reduced motion cells appear already divided and a change of power is a cut. Targets on a 390px phone are 48px. Without canvas or scripts the outline prints as headed lists.

## Not this

Not Contact Sheet, where a loupe enlarges flat frames in rows, and not Curiosity Cabinet, where a magnifier and a moving beam examine odd objects. Infinite Canvas zooms smoothly across a whiteboard; this has four fixed powers, one round field, and things that grow. It must never turn into a biology lesson, and nothing in it should look unpleasant.
