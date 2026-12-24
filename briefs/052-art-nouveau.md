---
id: 052
slug: art-nouveau
name: Art Nouveau
family: movement
origin: new
layout: column
navigation: scroll
motion: grow
storytelling: panels
complexity: 2
compute: light
---

# Art Nouveau

## Direction

Tall decorative panels from the turn of the last century hang one under another, like framed prints down a hallway. Each is far taller than it is wide, has an arched head, and is bordered by plant stems that swing in long whiplash curves; there is not a straight edge or a right angle on the page. In the first panel the person's name is lettered inside a round halo of stylised leaves, with one italic sentence about them underneath. The colours are quiet: sage, moss, old gold and a dusty rose on parchment. As the visitor reads downward the borders are still growing, so the page seems alive a little ahead of the eye.

## Visual identity

- **Palette:** parchment `#f1e8d3` ground, olive ink `#3a4028` for text and outlines, sage `#8a9a6b` leaves, moss `#56683f` stems, old gold `#b8923a` halos and lettering bands, dusty rose `#c98f86` flowers.
- **Typefaces:** Federo for headings and the name, modelled on the lettering of the period. Cormorant Garamond for text, its italic for the opening sentence and dates.
- **Texture and imagery:** every border is an SVG path whose stroke swells and thins like a pen line. Shapes are flat colour inside a dark outline, like enamel. Each section has its own plant: iris, wisteria, poppy head, honesty, ginkgo, laurel.

## Layout and navigation

One centred column, 620px at most, with wide parchment margins. A panel has an arched head carrying the section title in a gold band, a body of text, and a half-round foot with a motif. Scrolling is the only way through. A thin stem in the right margin marks progress with one bud per panel, which opens when reached and can be clicked. On a 390px phone a panel fills the width and the borders thin to one stem on the leading edge.

## Signature interaction

The vine keeps pace with reading. Each border is one stem rooted at the bottom corner that climbs only as far as the visitor has scrolled. Passing a job or project it puts out a leaf, and at the top of a finished panel it flowers. A careful reader leaves the page in bloom, a skimmer leaves buds.

## Motion

Stems lengthen along their paths, leaves open outward from the node, and buds unfurl over about 600ms. Growth follows scroll position, not a clock, so it never runs ahead of the reader. The one authored moment belongs to the leaf halo, which grows round the name from the bottom, closes at the top, and drops a single tendril toward the next panel.

## Storytelling

One tall panel per part, each with its own plant and border.

| Resume part | Appears as |
| :--- | :--- |
| About | The first panel: name in the leaf halo, the italic sentence, a paragraph, iris border |
| Experience | A wisteria panel, each job in an oval cartouche hung from the stem, newest at the top |
| Projects | Small arched niches, three across, each holding a project title and two lines |
| Skills | Rows of gold-ringed medallions grouped by area, one skill lettered in each |
| Education | A short ginkgo panel, one line per qualification under a single fan leaf |
| Contact | The last panel, where two laurel stems close into a wreath around the links |

## Any person's content

The experience panel grows by one cartouche per job. Six fit; with many more it divides into two panels titled by period. Niches are capped at nine, and "more work" adds rows. An empty section draws no panel and loses its bud. No photo is needed, since the halo frames a name and not a face. A long name is lettered on two or three lines and the halo stretches to an oval. Long paragraphs only make a panel taller, because stems repeat a curve unit to any height. In right-to-left scripts the root moves right and every curve mirrors; Federo is Latin only, so other scripts take a serif of their own.

## Accessibility and fallback

The ornament is decorative SVG hidden from screen readers, and each panel is a labelled section with a real heading. With reduced motion every border is drawn complete from the start. The buds are a keyboard-reachable list of links with a visible focus ring. Gold is never used for small text. At 390px nothing scrolls sideways and buds are 44px targets. If scripts fail, finished borders sit behind the text as static images.

## Not this

Not Victorian Ornament, whose engraved black frames are ruled, symmetrical and open on a click: nothing opens here and every line is a plant curve. Not Herbarium, where pressed specimens are the content; these plants are only ornament. Not Bonsai Growth, which grows one tree as the page's spine. Never clip-art swirls on a wedding invitation, and no drawn figures of people.
