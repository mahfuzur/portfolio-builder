---
id: 170
slug: loom-tapestry
name: Loom Tapestry
family: craft
origin: new
layout: column
navigation: scroll
motion: weave
storytelling: bands
complexity: 2
compute: medium
---

# Loom Tapestry

## Direction

A wall hanging is being woven while you read it. Down the middle of the page hang the warp threads, a few hundred pale vertical lines stretched from a wooden beam at the top. At first only a hand's width of cloth exists beneath the beam: a plain band holding the person's name in dark wool and a sentence about them. Below that, bare threads. Scroll, and a shuttle crosses from one side to the other trailing coloured yarn, a comb beats the new row up against the cloth, and the weaving grows downward a line at a time. Patterned bands of diamonds, chevrons and stripes separate one part of the story from the next, and the words sit on calm plain weave between them.

## Visual identity

- **Palette:** undyed wool `#ece3d0`, warp thread `#cbbd9c`, madder red `#a63f2c`, indigo `#263f6a`, weld gold `#c5982d`, text walnut `#2d251f`.
- **Typefaces:** Marcellus for band titles, Vollkorn for the text on the plain weave.
- **Texture and imagery:** cloth is drawn as rows of short horizontal dashes passing over and under the warp, dense enough to read as fabric. Pattern bands are generated on a small repeat grid. The shuttle is a boat-shaped piece of wood, and the selvedges are slightly uneven.

## Layout and navigation

One column, 720px wide at most, centred between two loom uprights. The page scrolls down in the ordinary way and the edge of the finished cloth, the fell, stays about two thirds of the way down the screen; everything above it is woven and readable, everything below is bare warp. A small woven ribbon at the left edge lists the bands and jumps to them. On a 390px phone the cloth fills the width, the uprights go, and the warp count is reduced so text keeps a clear ground.

## Signature interaction

Weaving by scrolling. Each notch of scroll throws the shuttle once, and its direction alternates, so the visitor's rhythm becomes the weaver's rhythm. Scroll back up and nothing unravels: the cloth stays made, and the shuttle waits at the fell where it was left.

## Motion

The shuttle slides across in 150ms, the yarn it leaves is pulled straight, and the comb knocks the row upward with a small jolt that runs through the bare warp like a plucked string. Pattern bands emerge row by row. The authored moment is the first pattern band, when a second colour enters the weave for the first time.

## Storytelling

The career is a length of cloth, read from the beam downward, one band per item.

| Resume part | Appears as |
| :--- | :--- |
| About | the heading band under the beam, with the name and a short note on plain weave |
| Experience | one wide band per job, bordered above and below by its own pattern stripe |
| Projects | narrower bands with a diamond border, each telling one project and its result |
| Skills | a striped band where each colour stripe is a group and skills are listed across it |
| Education | bands with a chevron border, giving the course, the place and the years |
| Contact | the fringe at the bottom, each knotted tassel labelled with one of the person's links |

## Any person's content

Band height follows the length of the text, so nothing is cut. Each section has its own border pattern and colour, and each job's stripe varies by a rule based on its title, so many jobs do not look identical. Past fifteen bands in a section the earliest are woven as single-line stripes that open when chosen. One job is one broad band, and the cloth is shorter. A section that is empty or missing is not woven and leaves no gap. No photo is used. A long name wraps on the heading band in a smaller size. Right-to-left scripts start the shuttle from the right and align text right, and non-Latin scripts use Noto Serif on the same plain ground.

## Accessibility and fallback

With reduced motion the whole cloth is already woven and the shuttle is not shown. The text is a normal document in the page, so the keyboard scrolls it and the ribbon links are focusable. Screen readers read every band as a heading and text, including those not yet woven on screen. At 390px type is 17px. Without scripts the bands print as a plain striped column.

## Not this

Not Cross-Stitch, a fixed sampler filled in by pointing at motifs; this cloth is made by scrolling. Not Rock Strata, which digs down through layers that already exist, and not Till Receipt, a paper strip printed from a slot. It must never place words on a busy pattern.
