---
id: 083
slug: teletext
name: Teletext
family: screen
origin: new
layout: onescreen
navigation: type
motion: stepped
storytelling: pages
complexity: 2
compute: light
---

# Teletext

## Direction

Television used to carry pages of text between the pictures, and this is one person's service. The whole site is a single frame of forty columns by twenty-four rows on black, coloured only in the eight pure broadcast colours and built from letters and chunky block graphics. Along the top row run the page number, the service name, the date and a ticking clock. Page 100 is the front page: the person's name in double-height letters, one sentence about them, and an index of three-digit numbers. Key in 200 and the career arrives; 300 brings projects. Four coloured prompts across the bottom row offer shortcuts. Nothing scrolls. Longer stories are split into numbered sub-pages that turn in place, the way they did on a living-room set.

## Visual identity

- **Palette:** black `#000000` ground, white `#ffffff` body text, yellow `#ffff00` headings, cyan `#00ffff` page numbers, green `#00ff00` and red `#ff0000` for prompts and rules. Pure blue and magenta complete the eight and serve only as heading backgrounds.
- **Typefaces:** Bedstead, an open face modelled on the character generator of old text decoders, for everything.
- **Texture and imagery:** pictures are mosaics of six-block cells, generated for each page header (a skyline, a wave, a row of books). No broadcaster's name, logo or page furniture is copied.

## Layout and navigation

One fixed frame, scaled by whole pixels to fit the viewport, with no scrolling at any size. The visitor types three digits; they appear in the top row as they are keyed and the page changes on the third. The four colour links answer to the keys R, G, Y and C and to on-screen buttons. Left and right step through sub-pages and H holds a turning page. On a 390px phone the frame fills the width, a numeric keypad, a hold key and the four colour keys sit below it.

## Signature interaction

Keying a number and watching the header hunt for it. After the third digit, the page counter in the top row runs through nearby numbers for a third of a second before it catches the one asked for. Every hundred is a section and every unit an item, so a visitor soon types 203 without the index.

## Motion

All movement is stepped. A page paints in three blocks of eight rows, top to bottom. The clock ticks in whole seconds, and sub-pages turn every ten seconds as a complete swap. The authored moment is page 100 building itself: header first, then the block-graphic banner, then the name in double height.

## Storytelling

The resume is spread over numbered pages.

| Resume part | Appears as |
| :--- | :--- |
| About | Page 110, linked from the front page: the person's account over one or two sub-pages |
| Experience | Page 200 is the list of jobs; 201, 202 and onward hold one job each |
| Projects | Page 300 lists projects; each has its own page from 301 with a mosaic header |
| Skills | Page 400: grouped lists in coloured columns, one group per sub-page if needed |
| Education | Page 500: courses and qualifications, set out like a results table |
| Contact | Page 600, and always the cyan prompt on the bottom row |

## Any person's content

Page numbers are allotted only to what exists, so a missing section has no hundred and no index line; keying an empty number shows "page not found" with a prompt back to 100. Each section has ninety-nine item pages, enough for many jobs, fifteen or fifty. A page holds eighteen rows of text and anything longer continues on sub-pages marked 1/3. The grid cannot show a photo, so block mosaics stand in. A long name breaks across two lines. For right-to-left scripts rows are set from the right, and for non-Latin scripts outside the font the frame keeps its grid but renders text in Noto Sans Mono.

## Accessibility and fallback

Reduced motion stops the row painting, the header hunt and the automatic turning of sub-pages. Keyboard use is the design, and the on-screen keypad gives the same to touch at 44px a key on a 390px phone. Because pure colours on black vary in contrast, body text is always white or yellow. Screen readers are given each page as a heading, text and a list of links, not as a grid of cells. Without scripts every page prints in number order.

## Not this

Not Boot Screen, which is moved with arrow keys through setup menus on a blue tube. Not TV Channels, where a knob changes programmes on a wooden set with static between them. Unlike Console, the visitor types numbers, not words, and the screen keeps no history. It must never imitate a real broadcaster's service.
