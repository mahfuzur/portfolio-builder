---
id: 164
slug: colour-press
name: Colour Press
family: machine
origin: new
layout: poster
navigation: layers
motion: press
storytelling: separations
complexity: 2
compute: light
---

# Colour Press

## Direction

Small print shops run posters through a stencil duplicator one ink at a time, and the colours never land in quite the same place twice. This site is one such poster on uncoated cream stock, printed in three spot inks: a deep blue, a warm red and a leaf green. Where two inks cross they make a third colour, and their edges show a sliver of misfit. In blue, biggest of all, is the person's name with one sentence under it. Each ink is a separation that holds its own share of the resume, and three swatches in the margin switch them on and off. Pull the red and green away and the blue plate stands alone, suddenly easy to read. Print them all and the poster is a crowded, cheerful whole with crop marks at the corners.

## Visual identity

- **Palette:** paper cream `#f4ecd8`, blue ink `#2238a8`, red ink `#c8321f`, green ink `#0b7a55`, overprint dark `#231c3a`, trim-mark grey `#8a8477`.
- **Typefaces:** Bricolage Grotesque for the name and headings at heavy weight, DM Mono for small text, dates and the colophon.
- **Texture and imagery:** inks are flat layers blended by multiply so overlaps darken. Large shapes are coarse dot screens, solid areas have a speckled grain, and each layer sits two to five pixels and half a degree off true. Registration crosses sit in the margin.

## Layout and navigation

A single portrait sheet. Blue holds the top third, red runs down the left column, green the right, and big screened shapes from each ink pass behind the others' text. The three margin swatches are the layers: click one to lift or lay that ink, double-click to print it alone. A fourth control lays all three. On a 390px phone the sheet is one column about three screens tall, scrolled normally, with the swatches fixed in a bar at the bottom.

## Signature interaction

Printing one separation alone. The other inks vanish, the chosen plate snaps into true registration, and its text grows a size, because a single colour has nothing to compete with. Lay the others back and they arrive slightly off, differently each time.

## Motion

Ink goes down as an impression. A layer arrives in one pass from top to bottom, as though the sheet were pulled through under a drum, with a darker band at its leading edge. Lifting a layer is instant. The authored moment is the first load: blank paper, then green, then red, then blue, the name landing last.

## Storytelling

The resume is split across three plates, each printed in its own ink.

| Resume part | Appears as |
| :--- | :--- |
| About | blue plate, the name, the opening sentence and a short paragraph beneath |
| Experience | red plate, a dated column of jobs, each under a heavy red rule |
| Projects | green plate, numbered blocks with a title and three lines each |
| Skills | green plate, a run of words set large and tight across the foot of the column |
| Education | red plate, a short list closing the jobs column, set in the mono face |
| Contact | blue plate, the colophon strip along the bottom edge next to the colour bar |

## Any person's content

Body text is only ever printed in one of the three dark inks on paper, never ink on ink, so it stays readable with all layers down. The sheet grows taller with content: one job makes a short red column and the green shapes fill the space, while many jobs lengthen the sheet, and past ten the earlier ones are set as single lines. An empty or missing section is simply not on its plate, and a plate with nothing left is dropped along with its swatch, giving a two-colour print. No photo is used. A long name steps down in size and breaks across three lines. Right-to-left scripts mirror the columns, and non-Latin text is set in Noto Sans at the same weights.

## Accessibility and fallback

With reduced motion layers appear and disappear at once, already in place. The swatches are toggle buttons with pressed states, so the keyboard operates them with Tab and Space, and the text order in the page follows the resume, not the plates. Screen readers always get all sections, whichever inks are showing. All three inks pass contrast on the paper. At 390px nothing scrolls sideways. Without scripts or blending the poster prints with all inks laid.

## Not this

Not Type Specimen, a foundry sheet where hovering inks one sample; here whole plates are laid and lifted. Not Anatomy Atlas, where transparent overlays peel back with a wipe, and not Woodblock Views, a series of separate prints. It must never use a full-colour image, a gradient or perfect registration.
