---
id: 016
slug: photocopy-zine
name: Photocopy Zine
family: print
origin: new
layout: collage
navigation: dragobj
motion: stepped
storytelling: pages
complexity: 2
compute: medium
---

# Photocopy Zine

## Direction

Pasted up at a kitchen table and run through an office copier at night. The whole thing is toner black on cheap white paper, a little crooked, with the grey halo that a scissored edge leaves on the glass. The person's name is spelled in ransom lettering, every letter clipped from somewhere different and stuck down at its own angle, and beneath it a strip of typewritten text says one sentence about them under a tab of masking tape. Torn blocks of text, halftone shapes, hand-drawn arrows, stars and one sheet of fluorescent pink crowd in around. None of it is fixed down. Any cut-out can be lifted and put elsewhere, and whatever moves does so in jerks, a few frames a second, like a flip-book.

## Visual identity

- **Palette:** copier white `#ecebe6`, toner `#151515`, copy grey `#8a8a86` for edge halos and smudges, flyer pink `#ff3d8b`, masking tape `#e6d7a8`.
- **Typefaces:** Special Elite for typed text, Permanent Marker for scrawled notes and page numbers, and a rotating mix of Bungee, Abril Fatface and Special Elite for ransom letters.
- **Texture and imagery:** toner dropout and speckle from SVG turbulence, torn edges from jittered clip paths, coarse halftone dots, staples, tape. Pictures are halftone shapes such as discs, stars and a pointing hand, never a face.

## Layout and navigation

Each page is a paste-up board of five to nine cut-outs placed by a seeded layout, tilted up to four degrees and allowed to overlap. Boards follow one another down the screen with a marker page number on each. The main thing a visitor does is pick cut-outs up and move them; a hand-drawn "turn over" arrow goes to the next board, and a "tidy" button puts everything back in reading order. On a 390px phone boards are mostly one cut-out wide, tilt is halved, and a drag begins only after a short press so that scrolling still works.

## Signature interaction

Lifting a cut-out to see what is pasted underneath it. Beneath a headline might be the earlier title, crossed out; beneath a paragraph, a marker note to self. An item may supply its own "underneath" line, and when it does not there is a photocopied ruler or the bare page number.

## Motion

Everything runs at eight frames a second. A dragged cut-out updates its position on each tick instead of gliding, and its torn edge redraws itself while held, the way hand-drawn animation boils. Dropped pieces stay exactly where they land. The authored moment is on arrival: a copier's bar of light steps across the blank sheet in twelve moves and the paste-up is there behind it.

## Storytelling

Each part of the resume is a page of the booklet.

| Resume part | Appears as |
| :--- | :--- |
| About | The cover with ransom-letter name and taped sentence, then a typed introduction in one block |
| Experience | A page per job: torn headline strip, typed paragraph, a drawn arrow pointing at the dates |
| Projects | Review pages with three small boxed write-ups, each beside a halftone shape and a marker note |
| Skills | A checklist torn from a ruled pad, ticked in marker |
| Education | A pasted-in library slip with stamped dates |
| Contact | The back page: a mail-order coupon with a dotted cutting line and the links |

## Any person's content

Ransom letters are generated per character, each taking one of six styles from a hash of its position, so any name works; a long name of fourteen characters or more takes two lines and shrinks past twenty-eight. Jobs get a page each up to eight, and with many more the oldest share a typed "back issues" list. Projects sit three to a page. An empty section is a page that was never stapled in, and the numbers close up. Long text carries on to a second scrap taped below, marked "(cont.)". No photo is used. For non-Latin scripts every glyph sits on its own scrap in one Noto face, varied by scrap shape, tilt and inversion instead of by typeface, and right-to-left names are laid from the right.

## Accessibility and fallback

The document stays in reading order wherever pieces are dragged, and moving them is never required. The name is ordinary heading text for screen readers, with the cut letters hidden from them. Cut-outs take keyboard focus: arrow keys nudge, Enter lifts and drops. Reduced motion removes the light bar and the boiling edge. Body text is always black on white and within two degrees of level. At 390px targets are 44px. Without scripts the paste-up is static.

## Not this

Not Instant Photos, whose prints slide with momentum; these stay where they are put. Not Neo-Brutalist, which is clean flat colour with outlines. Not Colour Press, built from misregistered ink layers. Tidiness would kill it, and so would unreadable text.
