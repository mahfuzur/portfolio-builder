---
id: 056
slug: ma-minimal
name: Ma Minimal
family: movement
origin: new
layout: asym
navigation: scroll
motion: fade
storytelling: verses
complexity: 1
compute: light
---

# Ma Minimal

## Direction

This design is built on the interval: the charged empty space that Japanese aesthetics calls ma. A paper-white page carries very little. There is a short block of text placed off-centre, a thin vertical label, and somewhere a single brush stroke in grey-black ink, then a long stretch of nothing before the next block. On the first screen the person's name sits low and to the right, small, with one sentence about them broken over three lines like a verse, and a brushed arc in the upper left that does not quite close. Every section is written the same way, in a few short lines. The asymmetry is strict: text and stroke never share the same half of the screen. Reading it is like stepping between stones set in raked gravel.

## Visual identity

- **Palette:** paper `#f4f1ea` ground, sumi ink `#22211f` for text and strokes, wash grey `#a7a39a` for labels and thin ink, hollow `#e3ded2` for the pale side of a stroke, seal vermilion `#b5402c`, used once.
- **Typefaces:** Shippori Mincho for the name and verses. Murecho, light, for labels, dates and long-form text.
- **Texture and imagery:** each stroke is an SVG path roughened by a displacement filter so its edge breaks like dry brush: an open circle, a dash, a dot, a diagonal sweep, an upright, a hook. A small square seal with the person's initials closes the page. No blossom, waves, bamboo or gates.

## Layout and navigation

A twelve-column grid in which a verse occupies only columns two to five or eight to eleven, alternating in a fixed sequence, with its stroke in the opposite half. The section label runs vertically along the outer edge. Seventy percent of a screen is left empty between verses. Scrolling is the only navigation, apart from six faint dots at the lower corner. On a 390px phone verses take 70 percent of the width, flush left then flush right, the stroke runs partly off the edge, and intervals shorten to 40 percent of a screen.

## Signature interaction

The gaps answer stillness. Each empty interval holds one faint line, a year or a place, that fades in only if the visitor pauses there for a second. Hurrying past shows blank paper. The visitor learns that the page has a tempo, and that slowing down is how to read the small facts between the verses.

## Motion

Fades and nothing else. A verse comes up over 900ms once it is fully in view; its stroke takes longer, about a second and a half, like ink settling into paper. Nothing slides or scales. The authored moment is the first arc, which deepens from pale wash to full black before the name appears beside it.

## Storytelling

Every part is cut down to verses of three lines: what it was, what was done, what came of it.

| Resume part | Appears as |
| :--- | :--- |
| About | The verse under the name: who they are, what they care about, where they are |
| Experience | One verse per job, with its years set vertically at the side |
| Projects | One verse each beside the diagonal sweep, the title as its first line |
| Skills | One verse per area, skills separated by wide spaces and no commas |
| Education | A two-line verse with school and year as the vertical label |
| Contact | The closing verse: an invitation, the links, and the vermilion seal |

## Any person's content

Verses repeat for each job. With many jobs, more than six, intervals halve, and beyond ten the oldest are gathered into one "earlier" verse of single lines. Text longer than three lines is folded: three show, and a small dot opens the rest in the sans face. An empty section leaves no verse and no stroke, only more space. Photos have no place on this page. A long name sets on two lines and never drops under 28px. Right-to-left scripts mirror the alternation and move labels to the other edge; scripts that cannot be set vertically get labels turned a quarter circle.

## Accessibility and fallback

Source order is linear even though placement alternates, and strokes are hidden from screen readers. The lines in the intervals are ordinary text in the page, so assistive technology reads them without waiting. With reduced motion everything is visible at once, including those lines. The six dots are keyboard links with a visible focus ring. At 390px body text is 17px and no verse is narrower than 240px. Without scripts nothing is hidden.

## Not this

Not Minimal Vintage, a centred catalogue of numbered entries in warm brown. Not Handscroll, a painted scroll panned sideways through landscape and calligraphy. Not Quiet Luxury, which fills each screen with one enormous headline. It must never turn into a souvenir: no faux-brush Latin lettering and no borrowed national motifs.
