---
id: 133
slug: double-helix
name: Double Helix
family: science
origin: new
layout: spine
navigation: scroll
motion: spin
storytelling: genes
complexity: 2
compute: medium
---

# Double Helix

## Direction

Nothing in this design is listed alone. Two strands wind around each other down the centre of an off-white page, one indigo and one coral, joined by rungs, and every rung is a pair: a skill at one end and a piece of work that used it at the other. At the very top the strands have not yet joined. They hang apart like an open zip, and between them sit the person's name and one sentence about them. Scrolling closes the zip and sets the helix turning, so rungs swing from the back to the front as they pass. The pair level with the reader's eye turns flat on and shows both of its labels. Brackets in the margin mark off stretches of rungs as named genes, one for each job.

## Visual identity

- **Palette:** page `#f6f4ef`, text `#1d2230`, skill strand indigo `#2d3a8c`, work strand coral `#e0654f`, rungs at rest `#c9cedb`, the facing pair `#f2c94c`.
- **Typefaces:** Bricolage Grotesque for gene names and the person's name. Figtree for rung labels and all running text.
- **Texture and imagery:** the helix is two sine curves drawn in SVG with line weight and overlap order standing in for depth, in flat ink like a textbook figure. No glow, no blue laboratory haze, no floating letters.

## Layout and navigation

The helix is a spine 220px wide in the middle of the page. Skill labels sit to its left and work labels to its right, level with their rung, and gene brackets run down the outer left margin. The visitor scrolls. A thin strip at the right edge shows the whole strand in miniature with a marker for the current position. On a 390px phone the spine narrows to 72px and moves to the left edge, and each pair is written beside it as two stacked lines.

## Signature interaction

Choosing a skill name. Every rung down the whole helix that carries that skill turns yellow, and the miniature strip marks each one with a tick. The visitor sees immediately whether a skill runs through the whole career, belongs to one job, or returned after years away.

## Motion

Rotation is tied to scroll distance: one full turn for every 900px, so the helix stops when the hand stops. Rungs narrow and dim as they go to the back and widen as they come round. The authored moment is the zip closing: over the first screen of scrolling the two loose strands draw together and take their first half turn.

## Storytelling

A gene is a named run of pairs, and the helix is read from the present at the top to the origin at the foot.

| Resume part | Appears as |
| :--- | :--- |
| About | the open top of the strand, with the name and the person's own paragraph between the two ends |
| Experience | genes, one per job, bracketed in the margin with role, employer and years |
| Projects | the work end of a rung, or a gene of their own for projects done outside a job |
| Skills | the indigo strand, and a flat ladder near the foot listing each skill once |
| Education | the oldest gene at the bottom, pairing each qualification with what it led to |
| Contact | the loose ends below the last rung, where the strands part and each carries a link |

## Any person's content

A gene has two to eight rungs. When a job has many more results, eight are shown and "read the full sequence" lengthens the helix in place. A job with no skills given still gets its rungs, drawn with a hollow left end and nothing invented. One job makes a short helix that keeps its open top and loose ends; fifteen make a long one, and the strip helps. A missing projects or education section leaves no gene. There is no photo. A long name spreads the open strands wider and wraps. Right-to-left scripts swap the strands so skills sit on the right, and on a phone the spine moves to the right edge.

## Accessibility and fallback

Under each gene heading the rungs are a list whose items read "skill, used for: work", which is what screen readers receive. Skill names are buttons, and from the keyboard a skip list jumps between genes. Reduced motion leaves a still twisted ladder that does not turn. At 390px labels wrap beside the spine with no sideways scroll. Without scripts the headed lists are the page.

## Not this

Not Commit Graph, a history line with branches whose dots open, and not Bonsai Growth, which puts out one branch per period as it grows. Trail Profile is also a spine, but dragged and seen side-on. Here the unit is always a pair. It must never use glowing stock biology imagery, and it says nothing about anyone's real heredity.
