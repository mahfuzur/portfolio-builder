---
id: 054
slug: minimal-vintage
name: Minimal Vintage
family: movement
origin: draft
layout: column
navigation: hover
motion: fade
storytelling: archive
complexity: 1
compute: light
---

# Minimal Vintage

## Direction

A reading room in a design archive, set on a page. Cream paper, faded brown ink, a little olive and charcoal, and a great deal of air. Work is presented the way a collection presents its holdings: every job or project is a catalogue entry with an accession number, a title in an old-style serif, a date range and two quiet lines of description. At the head, where an archive names the collection, stands the person's name, with one sentence about them in small italics like the card inside a box of prints. Beside each entry a small drawn plate waits at low contrast. Passing the pointer over an entry brings it and its plate forward while the rest of the page recedes, so attention rests on one thing at a time.

## Visual identity

- **Palette:** cream `#f3ecdc` ground, charcoal `#2e2b27` for the entry in focus, faded brown `#7a5c44` for entries at rest and for plates, olive `#6f7148` for stamps and cross-references, card buff `#e4d8bf` for slips.
- **Typefaces:** Libre Caslon Text for titles and the name. Karla for descriptions. Cutive Mono for accession numbers and slip fields.
- **Texture and imagery:** uncoated paper grain. Plates are brown line drawings generated from each title: a seeded arrangement of circles, rules and hatching, like a printer's diagram. A round olive date stamp marks education. No stains, no sepia photographs.

## Layout and navigation

One column, 560px wide, with entries separated by hairlines and 96px of space. On a wide screen each plate sits in the right margin beside its entry. Sections are headed as series, Series I to Series IV. Hovering is how the visitor reads: at rest an entry sits in faded brown with two lines of description; under the pointer it turns charcoal and its plate and slip fade up in the margin, shifting nothing below. On a 390px phone there is no pointer, so the entry nearest the middle of the screen counts as hovered while scrolling, and a tap holds it.

## Signature interaction

The catalogue slip. A hovered entry shows a small buff card in the margin with typed fields: series, dates, place, the full description and "see also" numbers. Every entry cited there brightens slightly on the page, so a skill lights the jobs that used it and a job lights its projects. The visitor learns how the pieces of a working life refer to one another.

## Motion

Only opacity changes: 300ms to come forward, 500ms to recede, and nothing moves or scales. The one authored moment is arrival. The page opens as blank cream, the collection title fades up alone, and then all entries appear together at resting ink, like a room coming clear as eyes adjust.

## Storytelling

The resume is catalogued as a small archive in four series.

| Resume part | Appears as |
| :--- | :--- |
| About | The collection note at the head: name, italic sentence, a "scope and content" paragraph |
| Experience | Series I, one entry per job, numbered by start year and order, such as 2019.02 |
| Projects | Series II, each entry with a plate drawn from its title and a result line |
| Skills | Series III, an index of terms; hovering a term brightens every entry that cites it |
| Education | Series IV, entries marked with the round olive date stamp |
| Contact | An "enquiries" slip at the foot with each link typed as a field |

## Any person's content

Entries repeat without redesign. A series with many entries shows the latest twelve and a "view full series" line that reveals the rest. An empty series is left out and the later numerals move up. No photo is needed because plates are generated. A long title wraps in the serif and steps down one size past 28 characters. Long descriptions are held to two lines in the column and given whole on the slip. In right-to-left scripts plates and slips move to the left margin, and non-Latin scripts take a book serif of their own.

## Accessibility and fallback

Hover is never the only route: keyboard focus brings an entry forward in the same way, and Tab walks entries in order. All descriptions are in the page for screen readers whatever their opacity. Resting text is faded brown at a contrast above 4.5 to 1, never fainter. With reduced motion nothing fades; every entry sits at full ink and focus adds a margin rule. At 390px the slip fades in as a panel fixed to the foot of the screen.

## Not this

Closest is Ma Minimal, though that places short verses off-centre beside a brush stroke and has no catalogue apparatus. Quiet Luxury works in full-screen scenes with oversized headlines. Card Catalogue is the furniture, a cabinet of drawers; this is the printed finding aid. Fake stains, torn edges and sepia filters are out.
