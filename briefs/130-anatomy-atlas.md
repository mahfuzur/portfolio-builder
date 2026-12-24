---
id: 130
slug: anatomy-atlas
name: Anatomy Atlas
family: science
origin: draft
layout: depth
navigation: layers
motion: wipe
storytelling: systems
complexity: 2
compute: light
---

# Anatomy Atlas

## Direction

Old atlases of the body were built in layers: a printed figure on paper, with clear leaves bound over it that each added one system. This design is one such plate. A plain standing outline, faceless and the same for everybody, is engraved on cream paper under the heading "Plate I" and the person's name, with one sentence about them as the caption. Four transparent leaves lie over it, each printed in a single ink: bone, muscle, vessels, nerves. They stand for what the person is built on, what they are strong at, where they have been and how to reach them. With all four down the plate is a dense tangle. The visitor lifts and lays the leaves in any combination, and labels on fine leader lines appear only for the system on top.

## Visual identity

- **Palette:** plate paper `#efe6d2`, engraving ink `#2a2622`, bone ochre `#b89a5a`, muscle red `#b5483c`, vessel blue `#3f5f8f`, nerve gold `#d2a11f`.
- **Typefaces:** Old Standard TT for plate titles, figure numbers and labels. Gentium Book Plus for captions, chosen for its wide script coverage.
- **Texture and imagery:** a schematic figure in hatched line, deliberately simple and without a face or any realism. Each leaf has a soft glare band and a slightly darker edge. Leader lines end in small dots. No colour wash and nothing clinical.

## Layout and navigation

The plate stands centre left at 560px wide with labels in both margins. To its right a narrow column holds the four leaf tabs, drawn as labelled sheet edges sticking out of the binding, and under them the caption for whichever label is chosen. Each tab is a switch that lays or lifts its leaf; lower leaves show through at a third of their strength. On a 390px phone the plate fills the width, labels become numbered dots with a numbered list beneath, and the four switches sit in a fixed row at the bottom.

## Signature interaction

Laying one leaf over another. Put muscle over vessels and each job's blue label picks up, in red beneath it, the skills that job used; lift muscle and the plate is plain again. The visitor learns relationships by stacking, which no single list would show.

## Motion

A leaf arrives or leaves as a straight wipe travelling from the outer edge to the binding in 450 milliseconds, led by a narrow band of glare. Labels switch at the wipe's edge as it passes them. The authored moment comes shortly after load, when the bone leaf lays itself over the bare outline as a demonstration. Nothing else moves.

## Storytelling

Each system of the body carries one part of the resume, and the base plate carries the person.

| Resume part | Appears as |
| :--- | :--- |
| About | the base plate: outline figure, name as the plate title, the caption beneath |
| Experience | the vessel leaf: main vessels labelled with jobs in order from the centre outward |
| Projects | organs printed on the vessel leaf, each fed by the job it belonged to |
| Skills | the muscle leaf, with skills grouped by region of the figure |
| Education | the bone leaf: the frame that everything else hangs on |
| Contact | the nerve leaf, with lines running to the margins and ending in links |

## Any person's content

A leaf carries twelve labels, six a side. With fifteen jobs, or many skills, the leaf splits into plates "a" and "b" with a small pager on its tab. A missing section means its tab is not printed, and the plate still works with two leaves. No photo is wanted: the figure is a diagram, not a portrait, and it does not change with the person. The plate title takes two lines for a long name; a long label wraps to three lines of 22 characters and continues in the caption. With right-to-left scripts the tabs sit on the left edge, labels turn toward the figure and the wipe reverses. Non-Latin text stays in Gentium or falls back to Noto Serif.

## Accessibility and fallback

The four tabs are switches named by meaning, "Muscle: skills", and the number keys one to four work them from the keyboard. Labels are buttons in reading order. Screen readers are given all four systems as headed lists whether or not a leaf is down. With reduced motion a leaf appears or vanishes at once. Switches are 44px high at 390px. Without scripts the bare plate prints above the four lists.

## Not this

Glass Gradient also stacks translucent sheets, but they drift and are switched for their look, not their meaning. Colour Press separates one print into inks that misregister, and Two Sides sets work against life. No gore, no medical realism, and never a face on the figure.
