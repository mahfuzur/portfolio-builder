---
id: 177
slug: patchwork-quilt
name: Patchwork Quilt
family: craft
origin: new
layout: bento
navigation: open
motion: weave
storytelling: patches
complexity: 2
compute: light
---

# Patchwork Quilt

## Direction

Somebody made this quilt over years from whatever cloth was in the house, and the page is that quilt laid flat. Patches come in three sizes, single squares, doubles and large four-square blocks, pieced edge to edge with narrow strips of plain sashing between them. Their prints are small and ordinary: gingham, ticking, dots, sprigs, a faded check. The biggest block sits a little above centre, cut from unbleached calico, and the person's name is worked on it in chain stitch above one sentence in plain running stitch. Each other patch carries a small woven label, the kind sewn into a collar, naming a job, a project or a memory. Pick a patch and a needle sews a dashed outline round it, then the cloth opens along that seam.

## Visual identity

- **Palette:** calico `#f3ead9`, indigo `#2f4a6d`, turkey red `#b5332e`, mustard `#d9a441`, sage `#8aa588`, dark thread and text `#3a2f2a`.
- **Typefaces:** Courgette for the stitched name, Bitter for reading text, Patrick Hand for the woven labels.
- **Texture and imagery:** every print is an SVG pattern of a few shapes in two colours, laid over a fine linen weave made with a turbulence filter. Seams are a 1px shadow with visible stitches. A soft highlight along each seam gives the puckering.

## Layout and navigation

The quilt is a bento of patches on a six-column grid at wide sizes, with the name block spanning two by two and a border strip of small squares along the bottom edge. Clicking a patch opens it where it lies: it grows to a four-by-three panel of plain calico, neighbours shuffle aside, and the same click on its label closes it. One patch is open at a time. On a 390px phone the grid is two columns, large blocks span both, and an opened patch takes the full width and pushes the rows below it down.

## Signature interaction

The running stitch. Choosing a patch starts a needle at its top corner, and a line of stitches travels round the edge, each one going down through the cloth and coming up a gap later. When the line meets itself the patch opens. The visitor learns which patches they have read, because the stitched outline stays.

## Motion

Thread moves over and under: stitches appear one at a time at about thirty a second, alternating visible and hidden, and the opened panel's text arrives line by line as if couched down with thread. One moment is authored: the name on first load, chain-stitched letter by letter in red. Nothing else moves until asked.

## Storytelling

Every item is a patch, and its print says what kind it is.

| Resume part | Appears as |
| :--- | :--- |
| About | The calico name block, opening to a paragraph and a note on life at home |
| Experience | Indigo ticking patches, one per job, labelled with role and years |
| Projects | Red gingham double patches, each opening to what was made and why |
| Skills | The border strip: small mustard squares, one word embroidered on each |
| Education | A sage sprig patch in the corner with the year stitched in a ring |
| Contact | The maker's label sewn to the bottom corner, with links as buttons |

## Any person's content

A quilt can be any size, so the grid adds rows as items arrive. One patch per job up to nine; many more than that and the oldest are gathered into a single scrap block that opens to a list. No projects means no gingham, and plain sashing fills the gap left by any missing section so the bento never shows a hole. No photo is needed. A long title wraps to two lines on its label and appears in full once opened. In right-to-left scripts the needle travels the other way and labels sit in the opposite corner; non-Latin names are drawn in a system face with the stitch effect applied to its outline.

## Accessibility and fallback

Each patch is a button with its label as the accessible name, and the opened panel is a region that screen readers announce. Tab moves patch to patch in reading order, Enter opens, Escape closes; keyboard focus shows as a contrasting whip stitch around the edge. Reduced motion draws the outline at once and shows the text immediately. On a 390px screen tap targets are a full column wide. Without scripts the page is a plain list of sections on calico.

## Not this

Not Cross-Stitch, a counted sampler of crosses on linen that is explored by hovering. Not Loom Tapestry, where rows are woven as the page scrolls. Not Bento Grid, whose tiles are interface cards the visitor rearranges: here nothing is dragged and the sizes are sewn in. It must never use photographed fabric or turn twee with hearts and ribbons.
