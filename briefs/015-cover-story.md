---
id: 015
slug: cover-story
name: Cover Story
family: print
origin: draft
layout: poster
navigation: arrows
motion: wipe
storytelling: spreads
complexity: 2
compute: light
---

# Cover Story

## Direction

The screen is the cover of an independent magazine, entirely black and white. As cover line, the person's name is set in a display serif so large it bleeds off both edges, over one graphic image made in code: a grainy halftone of overlapping discs, or a hard diagonal shadow, never a photograph. A thin strip above carries an issue number, a season and one sentence about who this is, and three small cover lines down the side tease what waits inside. There is nothing to scroll. Press the right arrow and a black panel sweeps across, leaving a full-bleed editorial spread behind it: a headline occupying half the page, a narrow column of text, a caption in tiny tracked capitals at the margin. One turn, one spread, one thought.

## Visual identity

- **Palette:** black `#0a0a0a`, paper white `#f6f5f1`, charcoal `#2b2b2b` for secondary panels, mid grey `#8c8c8c` for captions and folios, pale grey `#d8d7d2` for halftone tints and rules.
- **Typefaces:** DM Serif Display for the cover line and headlines. Work Sans for text, and in tracked capitals for captions.
- **Texture and imagery:** film-grain noise, halftone dot screens and hard-edged shadows. Each image is a composition generated from its story's title: discs, bars, a staircase of rectangles, one cropped giant letter.

## Layout and navigation

Every view is a single poster that fits the window exactly. After the cover come spreads of two pages, image on one and text on the other, swapping sides each turn, with headlines free to cross the gutter. Left and right arrow keys turn; arrow buttons sit in the bottom corners with a folio such as "04 / 11" between them. Spread two is a contents page of jump links. On a 390px phone a spread becomes one upright page, image in the top two fifths and text below; text that will not fit runs onto a further page, and a swipe does what the arrows do.

## Signature interaction

Turning with an arrow key and watching the panel's edge uncover the next headline letter by letter. Holding the key down flicks through spreads quickly, the way a magazine is riffled at a news-stand, and releasing it stops on whichever spread is showing.

## Motion

A black panel enters from the side being turned toward, crosses in 450 milliseconds and leaves the new spread beneath it; going back reverses the direction. Type and image do not move. The authored moment is the first turn, when the oversized cover line is sliced away by the passing edge and the contents page appears behind.

## Storytelling

The issue is paged as spreads.

| Resume part | Appears as |
| :--- | :--- |
| About | The cover, then an editor's letter in the first person with one large pull quote |
| Experience | A feature spread per job: headline, standfirst, 150 words, a caption with years and place |
| Projects | Portfolio spreads where the generated image fills both pages and text is a corner caption |
| Skills | An index spread set as one large typographic list in three weights |
| Education | A contributor-style note at the foot of the contents page |
| Contact | The back cover: one line, the links and the colophon |

## Any person's content

Each item gets a spread holding up to 170 words; longer text continues on a following spread marked "continued". With many jobs the newest six are features and the rest share a "previously" spread as a list, and the folio always shows the true total. One job simply makes a thin issue: cover, letter, feature, index, back cover. A missing section has no spread and no cover line. A long name is set on up to three lines sized so its longest word spans the width; because the bleed crops it, the full name is always repeated in the top strip. No photo is needed, since images are generated. Right-to-left scripts reverse the turning direction and the arrows; non-Latin cover lines use Noto Serif Display.

## Accessibility and fallback

All spreads are in the document as headed sections. The arrows are labelled buttons, the keyboard also has Home and End, and after a turn focus moves to the new headline so screen readers announce it with its number. With reduced motion the wipe becomes a cut. At 390px buttons are 48px. Without scripts the spreads stack into one long page.

## Not this

Slide Deck is also turned with arrow keys, but it is a presentation of points with an overview grid. Showreel wipes between projects on scroll. Pulp Paperback is a book of prose whose pages flip. A carousel of cards is what this must not slide into.
