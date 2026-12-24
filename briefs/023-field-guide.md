---
id: 023
slug: field-guide
name: Field Guide
family: print
origin: new
layout: spread
navigation: tabs
motion: inkdraw
storytelling: plates
complexity: 3
compute: medium
---

# Field Guide

## Direction

A naturalist's pocket guide, cloth-covered, small enough for a jacket and fat with coloured thumb tabs along its fore-edge. It lies open at a spread. The left page is a plate: one specimen in pen and a thin wash of colour, floating on the paper beside a scale bar, with numbered leader lines pointing at its parts. The right page holds the identification notes in a small serif, a name in italics, a one-line description, then "where found" and "field marks". At the front is a frontispiece with the person's name on a lettered title label and a sentence of introduction in a keeper's handwriting. None of the specimens is a real species. Each is grown by the program from the title of the job, project or skill it stands for, so the same words always produce the same leaf, shell or feather.

## Visual identity

- **Palette:** page `#f4efe1`, sepia ink `#3a2f25`, moss `#5d7a4a`, rust `#b5622e`, sky wash `#a9c4cf`, tab ochre `#d9a441`.
- **Typefaces:** Crimson Pro for notes and italic names, Caveat for pencilled field notes, Cabin for tab labels and plate numbers.
- **Texture and imagery:** pen line with a slight wobble over soft watercolour blooms, paper tooth, a ribbon marker. Drawings are parametric: leaves and sprays for jobs, shells and seed-heads for projects, feathers for skills, seeds for education, with lobes, spirals and banding set by a hash of the title.

## Layout and navigation

Plate on the left, notes on the right, one specimen to a spread. The thumb tabs on the outer edge are the navigation: Introduction, Habitats, Specimens, Marks, Origins, Sightings. A tab opens its section at the first plate, and numbered dots under the notes step through the rest. On a 390px phone one page shows at a time with the plate above its notes, and the tabs become a row of six coloured buttons along the bottom, 44px tall, with one-word labels.

## Signature interaction

Following a leader line. Each number on a plate matches a numbered field mark in the notes, and choosing either one inks that part of the drawing darker and underlines its note. A job is read the way a bird is identified, by a handful of distinguishing marks: night shifts, a team of six, the year the ward moved.

## Motion

When a plate opens, the pen outline draws itself along its paths in about a second and a half, the wash blooms in behind it, and the leader lines and numerals arrive last. Changing tab cuts straight to the new spread. The authored moment is the frontispiece, where a sprig grows around the title label and the lettering is inked after it.

## Storytelling

Each part of the resume is a set of plates behind a tab.

| Resume part | Appears as |
| :--- | :--- |
| About | The frontispiece and a "how to use this guide" page with a paragraph and a key to symbols |
| Experience | Habitat plates: a leaf or spray per job, larger for longer stays, place and years as "where found" |
| Projects | Specimen plates: a shell or seed-head per project with numbered facts as field marks |
| Skills | Plates of feathers in rows, nine to a page, each named |
| Education | Origins: a seed or seedling per qualification |
| Contact | Sightings: how to report one, the links, and a ruled page for notes |

## Any person's content

Jobs and projects get a plate each, and specimen size comes from real duration. A section with more than six plates starts with a checklist page for jumping, and with many, past twelve, the dots give way to "Plate 13 of 20". A plate carries up to five field marks; with none, the leader lines label the drawing with place and dates instead. A missing section loses its tab and the others spread out. A long title wraps to two italic lines, and long notes continue on a following page without a plate. No photo is needed anywhere. Right-to-left books are mirrored, plate on the right and tabs on the left; non-Latin scripts use the matching Noto Serif, slanted for names.

## Accessibility and fallback

The tabs are a tab list for the keyboard. Every plate has a generated description for screen readers, for example "an ink drawing of a five-lobed leaf standing for" the title, and field marks are an ordered list tied to their numbers. With reduced motion plates appear fully drawn. At 390px the bottom tabs apply. Without scripts sections are stacked and the drawings are static SVG rendered ahead of time.

## Not this

Herbarium mounts pressed plants that unfurl on hover. Sketchbook is a personal spiral notebook the visitor can draw in, and Case File is a dossier whose tabs fold it open. Real species names and plates copied from an existing guide are both ruled out.
