---
id: 031
slug: passport-stamps
name: Passport Stamps
family: paper
origin: new
layout: spread
navigation: pageturn
motion: press
storytelling: stamps
complexity: 2
compute: light
---

# Passport Stamps

## Direction

The site is a small booklet lying open on a dark desk: a travel document issued for one working life. Its pages are cream with a fine wavy security pattern generated from the holder's name. The first spread is the identity page. Name, occupation and base are printed in a machine-style face, a rosette of the holder's initials fills the square where a picture would go, and under Observations sits one human sentence. Turn the page and the stamps begin. Each employer or project has stamped this document on the way in and again on the way out: circles, ovals and boxes in blue, red and black ink, each a little crooked and unevenly inked, with a place around the rim and a date across the middle.

## Visual identity

- **Palette:** cover green `#1f3b33`, foil gold `#c8a653`, page cream `#f4eedc`, stamp blue `#2c4fa0`, stamp red `#b5393a`, printed ink `#26262e`.
- **Typefaces:** Fira Mono for the printed data lines; Barlow Condensed in capitals for stamp lettering; Spectral for page headings; Nanum Pen Script for handwritten endorsements.
- **Texture and imagery:** the security pattern is overlapping sine curves in a pale tint of the cover green. Stamps are SVG shapes with a displacement filter for broken ink, each rotated up to 9 degrees either way. The cover emblem is an invented compass monogram.

## Layout and navigation

One two-page spread at a time, about 880px wide, with a stitched gutter down the middle. Pages turn by clicking or dragging a corner or by the arrow keys. A page takes up to six stamps. Click a stamp and a handwritten endorsement about it appears in the nearest clear space of the facing page. On a 390px phone the booklet shows one upright page at a time, a swipe turns it, and the endorsement slides up as a strip from the bottom.

## Signature interaction

The visitor's own stamp. The last spread is headed Visits, with an ink pad and a hand stamp drawn beside it. Click anywhere on the page and the stamp comes down there, printing "Seen" with today's date. It is kept in the browser, so a returning visitor finds their earlier stamps and adds another.

## Motion

When a page arrives, its stamps land in date order about 180ms apart. Each drops from 115% size to 100%, squashes for one frame, and leaves ink that is darkest where it hit first; the page jolts 2px with every impression. The authored moment is the first entry stamp on the second spread, which lands alone and harder than the rest.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The identity page: name, occupation, base and the Observations sentence |
| Experience | An entry stamp and an exit stamp per employer, joined by a penned line; a current job has no exit |
| Projects | Full-width visa labels with an ornate border for major projects, small transit stamps for short ones |
| Skills | The Endorsements page: typed lines stating what the holder is qualified to do, grouped by kind |
| Education | Blind-embossed seals, shown by highlight and shadow only, one per qualification with its year |
| Contact | The Notify page at the back, the block naming whom to contact, with each line a link |

## Any person's content

No photo is required or accepted; the initials rosette is the design. A long name drops one size in the data line and may run onto a second line. Each job takes two stamps, so a page holds three jobs; someone with many, say fifteen, gets five entry pages, and the booklet adds leaves in pairs up to twenty-four pages. Beyond that the oldest entries share a "collected" page of small date-only stamps. If a section is missing, its pages are left out. Endorsements hold 70 words. For right-to-left scripts the booklet opens from the other cover and turns the other way; non-Latin names print in Noto Sans Mono.

## Accessibility and fallback

Each page is a section with a heading, and every stamp is a button whose name gives kind, place and date; screen readers get the endorsement straight after it. The keyboard turns pages with arrows and reaches stamps with Tab. Reduced motion: stamps are simply present and pages swap without turning. On a 390px phone a page is 358px wide and stamps are at least 64px across. Without scripts, all pages print in order as headed lists.

## Not this

Not Ticket Stubs, a loose pile of different tickets swiped one at a time; this is one bound document stamped in date order. Not Old Atlas: no map is needed, and an employer in the same town still stamps the page. It must never copy the cover, crest or page design of any real country's document.
