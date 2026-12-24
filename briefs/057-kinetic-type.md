---
id: 057
slug: kinetic-type
name: Kinetic Type
family: movement
origin: draft
layout: poster
navigation: scroll
motion: morph
storytelling: words
complexity: 2
compute: medium
---

# Kinetic Type

## Direction

No pictures, only letters big enough to be the picture. A hot vermilion floods the screen and a single black headline in a variable typeface runs across it from edge to edge. To begin with that headline is the person's name; under it, small and motionless, is one sentence about them. The headline is elastic. Scroll fast and its letters squeeze narrow and tall like a concertina; ease off and they spread wide and heavy; stop and they settle. Sections are single words, MADE, WORKED, KNOWS, and the page gets from one to the next by reshaping the letters instead of sliding content past. A short column of ordinary text under the big word gives the facts. Think of a gig poster that has learned to breathe.

## Visual identity

- **Palette:** vermilion `#ff4a1c` as the default ground, black `#0b0b0b` for type, off-white `#fffdf8` for the long-text panel and for type on cobalt. The person may swap the ground for acid yellow `#e8ff3a` or cobalt `#2440ff`; only one is ever on screen.
- **Typefaces:** Anybody, a variable face with a width axis from 50 to 150 and weights from 100 to 900, for the headline. Instrument Sans for the facts.
- **Texture and imagery:** none. Flat colour, with letter shapes cropped by the screen edge as the only form.

## Layout and navigation

One fixed poster. The headline is sized so the current word spans the full width at normal width and sits in the upper 60 percent. The facts column is bottom left, 34 characters wide; the list of words is bottom right and doubles as a menu. Scrolling does not move the page: each word owns a screen and a half of scroll track, and passing its end changes the word. On a 390px phone the headline turns a quarter and runs up the left edge at full height, with the facts in the remaining two thirds.

## Signature interaction

Scroll speed plays the type. Velocity is mapped to the width and weight axes, so a hard flick pulls the word thin and a slow drag lets it swell, with a small overshoot when the hand stops. The visitor learns straight away that the lettering is theirs to move, and tends to stay on a word longer because of it.

## Motion

Between words the letters compress to their narrowest until the headline is a row of black bars; the bars recount to the new word's length and widen into its letters. That morph takes 500ms. The authored moment comes first: thin bars stand on the colour, then open out into the person's name.

## Storytelling

Each resume part is one word. The person can choose the words; these are the defaults.

| Resume part | Appears as |
| :--- | :--- |
| About | The name itself as the headline, with their sentence and a paragraph below |
| Experience | WORKED, with jobs in the facts column as three-line items, newest first |
| Projects | MADE, each project a title, one line of what it was and one of what it did |
| Skills | KNOWS, skills as plain comma-free lines grouped by area |
| Education | LEARNED, the school, qualification and year on three lines |
| Contact | WRITE, the links set at double the size of other facts |

## Any person's content

Headline size is solved from each word, so a four-letter word is enormous and a fourteen-letter one is condensed to stay tall; a name past sixteen characters breaks onto two lines. With many jobs the facts column shows four at a time and the word keeps its place while extra scroll track pages through them. An empty section's word is never set. No photo exists in this design. Long paragraphs stop at 70 words and "more" raises the off-white panel. Anybody is Latin only: right-to-left and non-Latin scripts use a variable face of their own and morph by weight alone, mirrored.

## Accessibility and fallback

Each word is a real heading with its facts after it in the source, so screen readers ignore the morphing entirely. With reduced motion the axes are fixed and words change by a cut. Up and down arrows step between words from the keyboard and the word list is a set of links. Type is black on vermilion and yellow, white on cobalt. At 390px the facts stay at 16px. Should scripts not run, the words stack as large headings.

## Not this

Type Specimen is the quiet relative: a sheet of many samples that ink on hover. Title Sequence animates credits against graphic shapes in widescreen, and Constructivist Poster is built from diagonals and cut-outs. In this design letters never scatter, spin or explode, and no word stays unreadable beyond the half second of a morph.
