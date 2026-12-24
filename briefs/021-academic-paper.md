---
id: 021
slug: academic-paper
name: Academic Paper
family: print
origin: draft
layout: sidebar
navigation: hover
motion: still
storytelling: sections
complexity: 1
compute: light
---

# Academic Paper

## Direction

Here is a journal article with one person as its subject. White page, scholarly serif, and not a thing on it moves. The head of the page has a title phrased as papers phrase them, the person's name as sole author with a superscript mark pointing to their contact details, a line of received and accepted dates, and an abstract: one paragraph, opening with a plain sentence about who they are. Numbered sections come next in the order research uses, introduction, background, methods and results, discussion, references, and a contents rail on the left lists them and keeps your place. Figures are numbered line diagrams with captions. Tables are ruled above and below only. Small superscript numbers mark footnotes, and resting the pointer on one opens the note beside its line.

## Visual identity

- **Palette:** page `#fdfdfb`, ink `#1b1b1b`, link blue `#1a4b8c`, rule grey `#c9c9c9`, note tint `#f4f1e8` behind the abstract and open notes, caption grey `#555555`.
- **Typefaces:** STIX Two Text for the whole article, with its italics and small capitals. Source Sans 3 for the rail, figure labels and captions.
- **Texture and imagery:** none. Figures are SVG in black line with one blue: a timeline of bars drawn from the dates, and a small diagram joining skills to the projects that used them.

## Layout and navigation

Three parts on a wide screen: a fixed rail of 220px on the left with a running title and a two-level numbered contents, the article in a 680px column, and a 200px margin on the right where notes open. Hover is how the visitor explores. A footnote number shows its note, a citation in square brackets shows its full reference, and "see Fig. 2" shows a thumbnail of that figure. On a 390px phone the rail folds into a "Contents" disclosure above the title, the margin goes, and a tapped note opens under its paragraph.

## Signature interaction

Hovering a citation. The references are the person's real evidence, such as publications, talks, certificates, portfolio links and people willing to vouch, so every claim in the text can show its source at the moment it is read. A visitor finds that nothing here is asserted without backing.

## Motion

There is none. Notes appear and vanish without transition, the rail's current-section marker changes instantly, and scrolling is the browser's own. In place of an animated moment there is a composed one: the first footnote a visitor opens sits level with its marker in the margin, joined to it by a single hairline.

## Storytelling

The resume is organised as numbered sections of a paper.

| Resume part | Appears as |
| :--- | :--- |
| About | Title, author line and abstract, then section 1, Introduction |
| Experience | Section 2, Background, a subsection per job, with Figure 1 as a timeline |
| Projects | Section 3, Methods and Results: each project states aim, approach and finding |
| Skills | Table 1, with skill families as rows and where each was used |
| Education | The author note under the abstract and the first bars of Figure 1 |
| Contact | The corresponding-author footnote on the first page, repeated after the references |

## Any person's content

Subsections repeat per job without a cap, and when there are many, more than eight, the rail folds the subsections of whichever sections are out of view. The abstract stops at 150 words and any longer text moves into the introduction. With no projects section 3 is removed and the rest renumber. If no references are supplied, citations and the reference list are absent, and with no footnotes there are no superscripts. Figure 1 needs two dated items and is left out otherwise. A long title wraps and a long name runs on in the author line; an affiliation line is optional. There is no author portrait or photo. In right-to-left scripts the rail and margin swap sides. STIX covers Greek and Cyrillic, and other non-Latin scripts use Noto Serif.

## Accessibility and fallback

Every note is also a real link to an endnote, with a link back. Open notes can be reached, hovered and dismissed with Escape, and they open on keyboard focus too. The rail is a navigation landmark, and figures carry long descriptions for screen readers. Reduced motion changes nothing, since nothing moves. At 390px there is a single column. Without scripts notes work as endnotes, and a print stylesheet yields a clean paper copy.

## Not this

Proof is a mathematical paper of lemmas whose steps expand and are inked. Encyclopedia Entry is a reference entry reached by search. Dense Spec Sheet is filterable tables with no argument. Invented jargon played for laughs would make this a parody, which it is not.
