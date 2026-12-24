---
id: 127
slug: herbarium
name: Herbarium
family: science
origin: draft
layout: spread
navigation: hover
motion: grow
storytelling: specimens
complexity: 2
compute: light
---

# Herbarium

## Direction

An open folder from a plant collection lies on a buff desk. On the left-hand sheet a pressed plant is fixed to archival paper with thin strips of linen tape; the facing sheet is kept for the collector's notes. A typed label in the lower corner gives the person's name where a species name would go, with one sentence about them under "collector's remarks". Every job and every project is its own mounted plant, and the plant is drawn from the content: one leaf for each thing the person did there, a flower where there was a result. The leaves lie folded flat as pressed leaves do. When the visitor looks closely, a leaf opens under the pointer and a pencilled note about it appears in the margin opposite. It is slow, quiet and exact.

## Visual identity

- **Palette:** folder and desk `#d8cdb4`, sheet `#f4eedf`, ink `#2d2a26`, pressed leaf olive `#6f7a4a`, dried petal rose `#a8556a`, collection stamp violet `#4b4f8a`.
- **Typefaces:** Cutive Mono for typed labels. EB Garamond italic for the name line and sheet titles. Patrick Hand for the pencilled margin notes.
- **Texture and imagery:** plants generated as flat SVG shapes, slightly faded, with alternate leaves, visible midribs and tape strips across the stem. A round stamp on each sheet. No botanical prints and no photographs.

## Layout and navigation

Two facing sheets fill a wide screen: specimen on the left, notes on the right, with folder tabs along the bottom edge for the other sheets. The main act is hovering over the plant. Each leaf, flower and root answers with its note, and hovering a folder tab previews that sheet before a click turns to it. On a 390px phone the spread becomes one sheet above the other, a tap on a leaf does what hover does, and an "open all" button sits beside the label.

## Signature interaction

Looking closely at a leaf. It opens from its fold, a hairline runs from its tip across the gutter, and its note is written at the other end. The plant is a count: a tall specimen with seven leaves was a busy post, a single stem with one flower was one clear result.

## Motion

On arriving at a sheet the stem grows up from the base to its full height in under a second and stops, leaves still folded. That first stem, rising toward the label on the opening sheet, is the authored moment. A hovered leaf opens in 300 milliseconds and stays open. Nothing sways and nothing repeats.

## Storytelling

One mounted specimen per item, each with the same label fields: name, where it was collected, when, and by whom.

| Resume part | Appears as |
| :--- | :--- |
| About | the first sheet, a single sprig, with the person's own paragraph as collector's remarks |
| Experience | one leafy specimen per job, employer as locality, a leaf for each responsibility |
| Projects | flowering specimens, one per project, where the flower holds the outcome |
| Skills | a comparison sheet of single leaves in rows, one leaf shape per skill group |
| Education | a root specimen, one main root per qualification, labelled with place and years |
| Contact | the loans and enquiries slip pasted inside the back of the folder |

## Any person's content

Each job and project adds one sheet, so fifteen jobs make fifteen sheets and the folder tabs gain dividers by section. A plant carries seven leaves at most; when there are many more points, the remainder are listed on the notes sheet as "further notes". With no projects there are no flowering sheets and their divider is absent. No photo is ever mounted: the label is the only portrait. The label box grows taller for a long name, which wraps to two lines before it scales, and long paragraphs lengthen the notes sheet. In right-to-left scripts the spread is mirrored and the label moves to the lower left; non-Latin text swaps the typewriter face for a fallback serif.

## Accessibility and fallback

Every leaf is a button, ordered from base to tip, and keyboard focus opens it as hover does. The notes are a real list on the facing sheet, so screen readers get them whether or not anything has opened. Under a reduced motion setting stems are already grown and leaves already open. On a 390px screen the two sheets stack and the tabs become one swipeable row of 44px targets. Without scripts each sheet is a static drawing beside its full notes.

## Not this

Field Guide is the nearest neighbour: a thumb-tabbed pocket book of inked plates with identification notes that do not respond to the pointer. Insect Cabinet keeps its specimens pinned in drawers and never moves, and Garden Beds grows living plants by holding. This must never become floral wallpaper: every leaf has to stand for something written.
