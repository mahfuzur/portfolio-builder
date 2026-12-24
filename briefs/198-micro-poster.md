---
id: 198
slug: micro-poster
name: Micro Poster
family: spatial
origin: new
layout: poster
navigation: zoom
motion: still
storytelling: microtext
complexity: 2
compute: medium
---

# Micro Poster

## Direction

From across the room it is a poster: a tall sheet of off-white paper with the person's name in heavy condensed capitals along the top, one sentence beneath it, and below that a single large figure in black, by default their initials, otherwise a simple shape they choose such as a lighthouse, a bird or a bicycle. Step closer and the black turns out not to be solid ink. The figure, and the pale ground around it, are set tight with lines of type three pixels high, and that type is the entire resume, heavier where the figure falls and lighter outside it. A round lens follows the pointer and shows the words beneath at reading size. Nothing on the sheet moves, fades or slides into place.

## Visual identity

- **Palette:** paper `#f3f0e8`, ink `#141414`, tint text `#b9b4a6`, red section marks `#d7301f`, lens rim `#2b2b2b`, lens paper `#fffdf7`.
- **Typefaces:** Big Shoulders Display for the name, Inter for the microtext and the lens, chosen because it holds up when very small.
- **Texture and imagery:** the only image is the figure, and it exists only as a change of weight and colour in the text. A thin printed border and red marks where sections begin. The lens is a plain circle with a dark rim.

## Layout and navigation

A single upright sheet in the proportion of 1 to 1.414, fitted to the height of a wide screen, with a narrow key in the right margin listing the sections and where each begins. The visitor reads by magnifying. The lens is 220px across at eight times, and the wheel steps it between four, eight and sixteen. A click sets the whole sheet at reading scale around that point, where it scrolls like a page, and Escape returns. On a 390px phone the sheet fits the width and a tap goes to reading scale at the spot touched.

## Signature interaction

Finding out the picture is made of words. From a distance the red marks are specks down the figure; under the lens each is the first word of a section, and the key ties them together. A visitor reads the person as a whole image first and as sentences second.

## Motion

None. The lens sits exactly under the pointer with no easing, magnification changes in fixed cuts, and going to reading scale is instant. The authored moment is a composed still: on arrival the lens already rests on the first line of About, so the figure and the person's opening words are seen together.

## Storytelling

The resume is one continuous text, and its parts are regions of the sheet.

| Resume part | Appears as |
| :--- | :--- |
| About | The opening lines at the top of the figure, where the lens waits |
| Experience | The largest block; each job starts at a red mark with its years in bold |
| Projects | The lines that follow, each project opening with its title in small capitals |
| Skills | A band of single words divided by mid dots across the figure's widest part |
| Education | Two or three lines near the foot of the figure |
| Contact | The final line, repeated at readable size in the bottom margin as real links |

## Any person's content

Type size is solved between 2.5 and 5px so the resume fills the sheet once. If it is too short, the text repeats in the pale tint only; if it is long, with many jobs, the sheet grows taller. Nothing is capped, and more content gives a finer image. A missing section is simply absent from the text and the key. No photo is used and the figure is never a portrait: it comes from the initials or from twelve drawn shapes. A long name shrinks to fit two lines. For right-to-left scripts the lines run from the right and the figure is not mirrored. Dense non-Latin scripts are set no smaller than 4px.

## Accessibility and fallback

The microtext is the real document, headings and paragraphs scaled down by a transform, so screen readers read it normally and the browser's find works. A "read as a page" switch sets the same text at 18px in one column, which is also what shows without scripts. On a keyboard, Tab moves the lens from mark to mark and Enter goes to reading scale. There is no animation for reduced motion to remove. The switch is a 48px button at 390px.

## Not this

Type Specimen shows the name as samples at many sizes, inked on hover. Infinite Canvas is a board crossed by a moving camera at any scale. Contact Sheet puts a loupe over rows of small frames. This is one fixed sheet of running text. It must never be a bitmap, and never use text nobody could actually read.
