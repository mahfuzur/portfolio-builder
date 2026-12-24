---
id: 093
slug: fantasy-codex
name: Fantasy Codex
family: game
origin: draft
layout: scenes
navigation: tabs
motion: parallax
storytelling: lore
complexity: 2
compute: medium
---

# Fantasy Codex

## Direction

Open the clasp on an old book of lore and find that it is about someone living. Each section is a full-screen scene: a painted backdrop of hills, towers or forest in layered silhouettes, and over it a gilded frame holding a page of vellum. Ribbon bookmarks along the top of the frame are the tabs: Hero, Chronicle, Deeds, Abilities, Origin and Allies. The first scene shows a shield bearing the person's initials, their name in inscriptional capitals and one sentence in a plain book hand. Titles speak the language of legend; the text beneath them stays in the person's ordinary words. As the pointer moves, the backdrop's layers shift against each other, so the painting seems to have depth behind the gold.

## Visual identity

- **Palette:** vellum `#f0e3c4`, ink brown `#3a2a1c`, gold `#c9a13b`, lapis `#2c4a8a`, vermilion `#b5402d`, forest `#2f5d46`.
- **Typefaces:** Cinzel for titles and ribbons; EB Garamond for body text; Cinzel Decorative for the single large initial that opens each page.
- **Texture and imagery:** backdrops are five SVG silhouette layers under a gradient sky with painted grain; frames are gold line with corner knots; the shield takes one of twelve simple charges (star, tree, key, wave, book and others). No creatures, races, maps or emblems from any existing fantasy world.

## Layout and navigation

Six scenes, each filling the screen, entered through the ribbon tabs. On a wide screen the frame is 720px wide, centred, with the ribbons hanging from its top edge and the backdrop visible all round. Text longer than the frame scrolls inside it. On a 390px phone the frame fills the width, the ribbons become a row of six labelled tabs fixed at the bottom, and the backdrop shows as a band above the page.

## Signature interaction

The shield. On the Hero scene the visitor can turn the shield over to read its blazon, a sentence that explains in plain language why each colour and charge was chosen: a key for a locksmith's daughter, a wave for a childhood port. It is the person's own heraldry, and nothing on it is a rank or a score.

## Motion

Parallax carries it. Backdrop layers move by 4 to 40 pixels against pointer position, far layers least. Changing tab slides the old layers out and the new ones in at different speeds, so the scene appears to travel while the frame stays. The authored moment is the opening: the clasp lifts, the cover swings away and the first landscape assembles from back to front.

## Storytelling

The resume is retold as lore, with legend titles over plain words.

| Resume part | Appears as |
| :--- | :--- |
| About | "Hero": the shield, the name and the person's own account |
| Experience | "Chronicle": jobs as dated entries with a red initial for each |
| Projects | "Deeds": one framed entry per project, with what was asked and what was done |
| Skills | "Abilities": grouped lists under small painted devices, in words only |
| Education | "Origin": where the person learned their craft, told as a short origin story |
| Contact | "Allies": named colleagues or referees if given, then "Send word" with the links |

## Any person's content

A tab appears only for a section with content, so a missing section leaves five ribbons or four, respaced. The Chronicle shows every job, one or many; past a dozen it adds a line of year anchors at the top of the frame. Allies with no names given becomes simply "Send word". A setting swaps legend titles for plain ones such as Experience. No photo or hero portrait is used: the shield stands in. A long name is set on two lines of capitals and reduced. Right-to-left scripts hang ribbons from the right and mirror the frame's ornament; non-Latin text is set in Noto Serif with the decorative initial omitted.

## Accessibility and fallback

With reduced motion backdrops are still and tabs change without sliding. The ribbons are a true tab list worked by keyboard with arrow keys, and each scene is a tab panel with a heading. Body text is 19px ink on vellum; gold is never used for reading text. Screen readers skip the backdrop. At 390px tabs are 48px tall and tilt effects are off. Without scripts the six pages stack as one long vellum document.

## Not this

Not Character Sheet, a flat form of attributes and counters; this is scenes and prose. Not Victorian Ornament, a single column of engraved plates whose flourishes grow. Unlike Paper Diorama the parallax sits behind a fixed page and is not the thing explored. It must never borrow a known fantasy game's art, creatures or vocabulary, or bury plain facts in mock-archaic prose.
