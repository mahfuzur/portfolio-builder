---
id: 040
slug: house-menu
name: House Menu
family: paper
origin: new
layout: poster
navigation: hover
motion: lightsweep
storytelling: courses
complexity: 2
compute: medium
---

# House Menu

## Direction

A menu of heavy cream card lies on a dark tablecloth, and it is the whole page. At its head, where the name of the house would be, is the person's name in tall light capitals, and under it in italics one human sentence. Below, the card is set out in courses with thin gold rules between them. Jobs are the mains: each is a dish name in small capitals, a line of description in italics, and a row of dots leading to its years where a price would be. The room is lit by one candle. Wherever the pointer goes, a soft warm glint goes with it, the gold rules flash as it crosses them, and the dish beneath it says more about itself.

## Visual identity

- **Palette:** tablecloth `#1c1714`, card `#f2ead8`, ink `#2a211c`, foil gold `#c9a45c`, candle glow `#ffd9a0`, wine red for course headings `#7a2633`.
- **Typefaces:** Italiana for the name at the head; Cormorant Garamond, roman, italic and small capitals, for everything else.
- **Texture and imagery:** the card has a deckled edge cut with a rough clip path. Gold is a gradient that shifts with the light. A small ornament (a sprig, a fork, a star) sits between courses in gold line, and a candle flame is drawn at the top of the cloth.

## Layout and navigation

The card is a poster: one composed sheet with centred headings. On a wide screen it opens as three panels side by side, 1080px in all. Left: To Begin and Sides. Centre: Mains. Right: Today's Specials, The Cellar and To Finish. The visitor reads by moving the pointer; hovering a dish extends its one-line description to the full three or four lines. On a 390px phone the panels become one tall card read by scrolling, the dish nearest the middle of the screen is treated as the one under the light, and a tap pins it open.

## Signature interaction

Off-menu items. A few lines are pressed into the card without ink, the way a blind stamp is: things the person does outside work. When the glint passes over them the pressed edges catch it and the words can be read. The visitor finds them by wandering.

## Motion

The glow is a radial highlight about 300px across that trails the pointer by 120ms. Gold rules and ornaments carry a narrow bright band that travels along them as the light crosses. The authored moment is on arrival: the candle is lit, and one sweep of light runs from the head of the card to its foot.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | To Begin: two or three small dishes, each a short statement about the person |
| Experience | Mains: one dish per job, role as the dish, employer and work as the description, years after the dots |
| Projects | Today's Specials: boxed in a gold rule, each with a line on what it was and what came of it |
| Skills | Sides: a plain list in small capitals, three or four groups, with no description lines |
| Education | The Cellar: set like a wine list, with the year first, then the course and the place |
| Contact | To Finish: the last course, where each sweet is a link |

## Any person's content

Mains shows up to six dishes; when a person has many jobs, ten or fifteen, the earlier ones are gathered under "Also served" as one centred paragraph. A course that is empty is left off and its panel closes up: no projects means no Specials box. Dish names wrap to two centred lines at most; long names at the head step down two sizes before wrapping. Descriptions are held to 45 words. No photo is used. For right-to-left scripts the dot leaders run the other way and the years sit on the left; non-Latin scripts fall back to Noto Serif.

## Accessibility and fallback

Every full description is in the page and is revealed on focus as well as hover, so a keyboard user tabbing through the dishes gets the same card, and the light moves to whatever has focus. Off-menu lines are real text: screen readers read them in place, and with reduced motion or no pointer they are printed in pale ink at readable contrast. Text contrast never depends on the light. At 390px text is 17px. Without scripts every description is shown in full.

## Not this

Not Type Specimen, another hovered poster, where the samples are the subject and ink is pressed on. Not Lantern House, where rooms are dark until the lamp reaches them: this card is always legible and the light only adds. It must never show prices or a currency.
