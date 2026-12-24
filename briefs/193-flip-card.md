---
id: 193
slug: flip-card
name: Flip Card
family: spatial
origin: new
layout: onescreen
navigation: open
motion: spin
storytelling: faces
complexity: 1
compute: light
---

# Flip Card

## Direction

A plain surface the colour of a dark green desk blotter, and lying on it, dead centre, a single business card. That is all there is and all there will be. The card is thick cotton stock with an orange painted edge, and its front is printed with the person's name, what they do, and one sentence about them, pressed into the paper. Small folded corners carry one-word labels. Click the card and it turns over; click a corner and it hinges open like a tiny booklet, then again into a short concertina, each new face holding one part of the resume. Because every face is the size of a card, each can say only what fits. The page does not scroll and the card does not grow.

## Visual identity

- **Palette:** desk `#24332e`, card `#f6f1e7`, ink `#1b1b1b`, edge orange `#e4572e`, deboss shadow `#d9d2c3`, quiet text `#6d6a63`.
- **Typefaces:** EB Garamond for the name and reading lines, Jost in small spaced capitals for labels, dates and links.
- **Texture and imagery:** paper fibre from fine noise, type sunk a hair into the surface with an inner shadow, and a thin band of orange where the edge shows during a turn. One soft shadow under the card. The desk is flat colour.

## Layout and navigation

One screen with one object. On a wide display the card is 520 by 300px at the centre. Closed, it shows one face; opened, two faces side by side. Each face has labelled corners for what lies behind it, and clicking a corner opens that face in place. Clicking the middle of the card turns it front to back. On a 390px phone the card stands upright at 86 percent of the width and opens top and bottom along its short edge.

## Signature interaction

The limit. A face holds about 45 words or four list lines, and what does not fit is reached through a dog-eared corner marked "2 of 3" that spins to a continuation face. The visitor gets a resume pared down by the format itself and can hold the whole of it in mind.

## Motion

Every change is a rotation. A flip turns about the card's centre line over 600ms while the card lifts and its shadow spreads; an opening hinges about an edge and settles with a small rock. Arrival is the authored moment: the card is tossed onto the desk, half a turn in the air, and lands face up.

## Storytelling

Each section is one face of a folded card.

| Resume part | Appears as |
| :--- | :--- |
| About | The front: name, role and sentence, with a paragraph on a continuation face |
| Experience | Inside left: the four most recent jobs, a line each, older ones behind a dog-ear |
| Projects | Inside right: three projects, a title and one line apiece |
| Skills | First concertina face: three short columns of words |
| Education | Second concertina face: places and years on two lines each |
| Contact | The back: links set large beside a monogram pressed from the initials |

## Any person's content

The caps do the work. With many jobs, continuation faces of four lines follow each other for as long as needed, and the card looks no thicker. A missing section has no face and no corner label; given only About and Contact, this is an ordinary two-sided card. A long name steps down three sizes, then takes two lines. No photo is used: the monogram comes from the initials, or from the first character of each name part in scripts without capitals. Right-to-left scripts put the hinge on the right and reverse the flip. Non-Latin text sets in a system serif with the same pressed shading.

## Accessibility and fallback

Corners are buttons and each face is a labelled region. The keyboard arrows turn to the next or previous face, and Enter opens a focused corner. Every face is in the page for screen readers as a headed section. Faces swap with a 150ms cross-fade under reduced motion. At 390px corners are 48px. Without scripts the faces sit in a column, each drawn as its own card.

## Not this

Not Card Spread, a deck of role cards dealt into a fan. Not Turning Object, a solid form that changes shape as it rotates. Not Origami, a square sheet creasing itself into figures. A scrollbar inside a face, or a long page with a card for a header, would break it.
