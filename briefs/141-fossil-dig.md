---
id: 141
slug: fossil-dig
name: Fossil Dig
family: science
origin: new
layout: onescreen
navigation: draw
motion: particle
storytelling: finds
complexity: 3
compute: medium
---

# Fossil Dig

## Direction

An excavation square, seen from above and held on one screen. Red and white string divides the sand into a grid, each cell tagged with a letter and a number, and a scale bar and a brush lie at the edge. A small slate propped in the corner has the person's name chalked on it with one sentence about them; that much is given freely. The rest is under the sediment. The visitor's pointer is the brush, and every stroke sweeps sand aside in a puff of dust to show a little more of what lies beneath: a coiled shell, the print of a leaf, a line of vertebrae running from one cell into the next. When enough of a find is clear, a numbered tag is set beside it and its story is entered in the register.

## Visual identity

- **Palette:** dry sand `#d9c29a`, damp earth `#9a7b55`, bone and shell `#f1e8d5`, grid string `#c9402f`, tag and register ink `#2a2420`, slate and tool steel `#5b6b73`.
- **Typefaces:** Rock Salt for find tags and the chalked slate. Work Sans for the finds register.
- **Texture and imagery:** sediment is a grainy canvas layer that brush strokes erase with a soft edge. Finds are pale line-and-fill drawings: spiral shells, fern fronds, single bones, footprints. No cartoon dinosaurs.

## Layout and navigation

The square fills the left two thirds of a wide screen and the finds register the right third; nothing scrolls. Dragging the brush across the sand is the main act. The register lists each section with its finds, shown as "not yet uncovered" until tagged, and always offers two buttons: "site report", which lists everything as text, and "clear the square". On a 390px phone the square takes the full width at the top, the finger is the brush, and the register below shows one find at a time with previous and next.

## Signature interaction

Uncovering the backbone. The jobs are one articulated spine curving across several cells, newest at the head. A visitor who exposes one vertebra can see which way the line runs and follows it with the brush, reading the career in order because the ground leads them along it.

## Motion

Each stroke throws up twenty to forty grains that arc, drift to one side on a light breeze and fade within 600 milliseconds, more of them when the brush moves fast. The authored moment comes when a find is seven tenths clear: a last breath of dust blows off it and the tag drops into place.

## Storytelling

Every item is a find with a tag number, and each section has its own kind of remains and its own cells of the grid.

| Resume part | Appears as |
| :--- | :--- |
| About | the chalked slate, and one small shell already lying clean on the surface |
| Experience | a single spine, one vertebra per job, laid in order across the grid |
| Projects | separate shells and leaf prints, one per project, near the bone they belong to |
| Skills | a scatter of small shells in one cell, each with its own little tag |
| Education | a trail of footprints, one print per qualification, at the oldest edge |
| Contact | the label tied to the corner peg, visible from the start, with the person's links |

## Any person's content

The grid runs from three by two cells to five by four, sized to the content. Fifteen jobs make a spine of fifteen vertebrae in an S; one job is a single long bone on its own. When a section has many items, more than twenty, the smallest lie ready cleaned in a tray at the edge. With no projects the grid shrinks, so nobody brushes an empty cell for nothing. No photo lies under the sand. A long name takes up to three chalk lines on the slate, and long text lives only in the register. Right-to-left scripts put the register on the left and letter the grid from the right.

## Accessibility and fallback

Brushing has a keyboard path: each cell is a button, arrows move between cells and Enter clears one. The register is a polite live region that announces each find, and screen readers can open the full site report at any time whatever is still buried. With reduced motion there is no dust and sand simply disappears under the brush. The register's controls are 44px at 390px. Without canvas the site report is the page.

## Not this

Not Graffiti Wall, where drawing adds paint to a long wall: here drawing only removes. Not Rock Strata, a scrolled column of dated bands, and not Darkroom, where a print comes up while it is held in a tray. It must never hide a resume from a reader in a hurry: the report button is always in view.
