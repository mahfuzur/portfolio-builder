---
id: 018
slug: type-specimen
name: Type Specimen
family: print
origin: new
layout: poster
navigation: hover
motion: press
storytelling: specimens
complexity: 2
compute: light
---

# Type Specimen

## Direction

Foundries print specimen sheets to sell a typeface. This one uses the same form to show a person. A single sheet of warm paper carries their name across the top at the largest size the width allows, its point size noted in small red figures in the gutter, and directly under it a 48 point line that is one sentence about them. From there the sheet steps down the way specimens do: a word at 72 point, a phrase at 36, a paragraph at 14, a block of small text at 8, each labelled with size, weight and a short style name. Samples are printed in black. Rest the pointer on one and it is struck again in red, pressed visibly into the paper, while a margin note explains what that line means in this particular life.

## Visual identity

- **Palette:** paper `#f3efe4`, black `#161412`, second-colour red `#c8321e`, blue-grey `#8f9aa0` for hairlines and size labels, impression shadow `#d9d1c0` for the bite around pressed type.
- **Typefaces:** Fraunces is the family on show, in every weight, italic and optical size. Commissioner sets the labels, sizes and notes.
- **Texture and imagery:** letterpress bite, drawn as a one-pixel shadow and highlight around inked forms, with slightly uneven ink on the largest sizes. Printer's ornaments in SVG: a pilcrow, a pointing hand, a row of fleurons.

## Layout and navigation

The sheet is one composed poster roughly a screen and a half tall. Rows run in descending size; each has its size label in the left gutter, the sample across the middle, and a note column on the right that shows the note for whichever sample is under the pointer or has focus. Hovering is the whole navigation: the visitor runs down the sheet as one runs a finger down a specimen. On a 390px phone there is no hover, so every note is printed in grey under its sample and a tap applies the red.

## Signature interaction

Inking a sample. Under the pointer a black line takes its second colour and its note appears alongside: the job title at 60 point turns out to be eleven years in one hospital, the italic phrase a thing a colleague once said. Reading the sheet is a matter of asking each line what it stands for.

## Motion

A hovered sample dips one pixel, takes red at full density and relaxes slightly as wet ink does, while the shadow around it deepens; on leaving it returns to black. Nothing else moves. The authored moment is the name on arrival, which appears first as a blind impression with no ink and is then printed.

## Storytelling

Every part is shown as a type specimen.

| Resume part | Appears as |
| :--- | :--- |
| About | The name at display size, the 48 point sentence, then a paragraph specimen at 14 point |
| Experience | A waterfall with one line per job, newest largest, labelled with employer and years |
| Projects | Paragraph specimens, each set in a different weight or italic and titled like a style |
| Skills | The character set: small words in a ruled grid, rows grouped by family |
| Education | A line of small capitals in the "also available" strip near the foot |
| Contact | The foundry imprint at the bottom, "enquiries to", with a pointing hand and the links |

## Any person's content

The waterfall has a line per job, with sizes computed in equal ratio steps from 96 point down to 18, so three jobs and twelve end at the same floor. With many more than twelve, the remainder run on as a 12 point paragraph. A long line steps down until it fits on two lines, and its label always shows the true size. The name is fitted to the width and breaks at spaces. Six projects are shown as paragraph specimens and further ones as a two-column list. A missing section's row is removed and the sizes are computed again. No photo is used. For non-Latin scripts the family on show becomes the Noto Serif for that script, and the labels say so; right-to-left sheets put size labels in the right gutter.

## Accessibility and fallback

Notes follow their samples in the document and are tied to them as descriptions, so screen readers read both. Keyboard focus does everything hover does. With reduced motion only the colour changes. Red on paper passes 4.5 to 1. At 390px all notes are visible. Without scripts the notes are printed under every sample.

## Not this

Not Kinetic Type, one headline that stretches with scroll speed. Not House Menu, a card of courses under a candle glint. Not Micro Poster, a picture made of tiny text read through a magnifier. Filler sentences would make it a font-pairing demo, so every sample has to be true.
