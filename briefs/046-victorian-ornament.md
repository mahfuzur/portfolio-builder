---
id: 046
slug: victorian-ornament
name: Victorian Ornament
family: movement
origin: draft
layout: column
navigation: open
motion: grow
storytelling: plates
complexity: 2
compute: light
---

# Victorian Ornament

## Direction

The page opens on a title page of the kind a proud printer set in the 1880s: every line in a different display face, centred, with small words like OF and THE dropped between the large ones. The person's name is the largest line, in a fat face, and the subtitle beneath it, in italics, is one human sentence. A tailpiece of engraved leaves closes the block. Below, down a single column, come the plates. Closed, each is only a title band with a plate number and a decorated rule. Click one and its border comes alive: flourishes grow out from the four corners, curl, put out leaves and meet along the edges, and the frame lengthens to hold the text, which begins with a large decorated initial. The more plates stand open, the more ornate the page.

## Visual identity

- **Palette:** paper `#f1e6cf`, ink `#1f1a17`, oxblood `#7b1e22`, bottle green `#23493a`, gilt `#b08d3c`, paper shade `#dcccaa`.
- **Typefaces:** Old Standard TT for text; Abril Fatface for the name and plate titles; Ewert for one ornamented line per title; Playfair Display SC for small catchwords.
- **Texture and imagery:** all ornament is SVG line in ink: scrolls, acanthus leaves, pointing hands, ruled bands of repeating units. Shading is by parallel hatching, never by blur. Decorated initials sit in a hatched square with a vine through the letter.

## Layout and navigation

One centred column, 680px wide. The title page takes the first screen; six plates follow, each a closed band 96px high. Clicking a band, or pressing Enter on it, opens the plate in place: the frame extends downward and the text is set inside it in a single measure with a five-line initial. Any number can stay open, and a second click on the band closes it. On a 390px phone the column is the full width less 16px margins, borders slim to one rule with four corner pieces, and the initial spans three lines.

## Signature interaction

Growing a border. Each plate's ornament is generated from its title, so the curls on Employments differ from those on Works. Open one and watch the corners send out stems that find each other. A visitor who opens every plate ends with a page as crowded as a playbill; one who opens a single plate has a quiet page with one framed thing on it.

## Motion

Stems lengthen from each corner along their paths over 900ms, leaves open from buds as the stem passes, and the frame's sides are ruled last. The authored moment is on the title page, where the tailpiece grows from a single dot into its full spray of leaves as the page loads.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | Plate I, "To the Reader": a paragraph or two with the largest decorated initial |
| Experience | Plate II, "Of Employments": each job an entry led by a pointing hand, with years in the margin |
| Projects | Plate III, "Works and Undertakings": oval medallions, two abreast, one project in each |
| Skills | Plate IV, "Accomplishments": set as a playbill, a line per skill group in changing display faces |
| Education | Plate V, "Instruction": place, course and year as centred lines with a rule between each |
| Contact | The colophon: "Enquiries may be addressed to", the links, and a closing tailpiece |

## Any person's content

Entries repeat within a plate: one job is one entry, and many jobs, fifteen or more, simply lengthen the plate while the border repeats a unit every 120px. Medallions cap at eight, after which projects are listed as entries. A plate with nothing to hold is not printed and the others are renumbered: no projects, no Plate III. Long names move from the fat face to a condensed weight of the text face and may fill two lines. No photo is needed; a medallion with engraved initials sits where a frontispiece portrait would. Right-to-left scripts mirror the pointing hands and margins; non-Latin scripts use Noto Serif.

## Accessibility and fallback

Plates are disclosure buttons with headings and their text is in the page, so screen readers and keyboard users open and read them in order with Tab and Enter; ornament is hidden from assistive technology. Reduced motion: borders appear complete and at once. On a 390px phone text is 17px and bands are 64px tall. Without scripts every plate is printed open inside a plain double rule.

## Not this

Not Art Nouveau, which also grows plant lines down a column, but as you scroll and in flowing asymmetric curves; this is symmetric, engraved and opened by hand. Not Plain Text, a bare column of notes that open. It must never use sepia photographs or mock-antique spelling.
