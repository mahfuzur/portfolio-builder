---
id: 184
slug: honeycomb
name: Honeycomb
family: nature
origin: new
layout: objects
navigation: hover
motion: grow
storytelling: cells
complexity: 2
compute: light
---

# Honeycomb

## Direction

Seen close, a comb is rows of six-sided cells, most of them empty. This design is that surface, pale wax on a dark hive wall, with the cells gathered in clusters and stretches of unbuilt outline between. A smooth capped area in the centre bears the person's name and one sentence, the way a finished part of comb is sealed over. Each remaining cell holds one small thing: a job, a project, a single skill. Rest the pointer on a cell and it warms from straw to amber while the six around it warm a little too, then honey rises inside and a wax card spreads out with the full story. Cells that have been read stay full, so the comb slowly records the visit.

## Visual identity

- **Palette:** hive wall and text `#2a1c0f`, pale wax `#f0d9a0`, warm wax `#e0b659`, honey `#d98a12`, deep amber `#a85d0c`, capping `#fbf3dc`.
- **Typefaces:** Bricolage Grotesque for the short labels inside cells, Source Serif 4 for cards.
- **Texture and imagery:** cells are SVG hexagons with thick, slightly irregular walls and a darker floor. Honey is a gradient with a curved top edge and one highlight. Unbuilt comb is a thin outline only. No bees crawl about and nothing is photographed.

## Layout and navigation

The comb is a field of separate cells, each about 116px across on a wide screen, grouped in rings of 1, 7 or 19 around the capped centre, with a caption pressed into the wax by each cluster. Hovering a cell is the way in: its card stays open while the pointer is on the cell or the card, and a click pins it. On a 390px phone cells run three across, the comb scrolls down cluster by cluster, a tap takes the place of hover, and the card opens as a sheet from the bottom.

## Signature interaction

Filling and staying full. Every cell visited keeps its honey, so one glance shows what is still unread. Neighbours matter: a project is placed against the job it came from, and the shared warmth when either is touched points the visitor to the other.

## Motion

Honey rises from the floor of a cell over 600ms with its surface curving up at the walls. Cards grow outward from the cell's edge and warmth spreads to neighbours as a slow change of colour. The authored moment is capping: when the last cell in a cluster is read, a pale lid grows across the whole cluster in the order it was read.

## Storytelling

One cell per item, one cluster per section.

| Resume part | Appears as |
| :--- | :--- |
| About | The capped centre; hovering thins the cap to show a paragraph beneath |
| Experience | A cluster of job cells wound in a spiral, the newest at its centre |
| Projects | A cluster of titled cells, each set against the job it grew from |
| Skills | Half-size cells in the gaps between clusters, one word each, with no card |
| Education | A small cluster of up to three cells near the top edge |
| Contact | A row of cells along the bottom, full from the start, each one a link |

## Any person's content

Clusters are sized by content. One job is a single cell with six empty outlines round it, which looks right, because comb is mostly unbuilt. A section with many items shows eighteen and a "more" cell that builds another ring when touched. A missing section has no cluster, and outline fills the space. Labels take two lines of fourteen characters; a long title is cut at a word end and given in full on the card. There is no photo cell. For right-to-left scripts the spiral winds the other way and cards open leftward, while the hexagons themselves need no mirroring. Non-Latin labels drop to one line.

## Accessibility and fallback

Each cell is a button, and focus fills it exactly as hover does. Tab moves between clusters and arrow keys between cells, so the comb is fully usable from a keyboard. Screen readers hear each cluster as a named list. Honey and cards appear at once under reduced motion. Cells on a 390px phone are 124px across, well above the minimum tap size. Without scripts the page is a set of lists on a wax-coloured ground.

## Not this

Periodic Table is a rectangular chart grouped by family that glows on hover and keeps no memory of it. Tile Mosaic turns square tiles to change a pattern, and Skill Tree unlocks nodes along branching lines. Cartoon bees and dripping honey lettering are out.
