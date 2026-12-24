---
id: 138
slug: proof
name: Proof
family: science
origin: new
layout: column
navigation: open
motion: inkdraw
storytelling: theorems
complexity: 1
compute: light
---

# Proof

## Direction

A mathematics paper makes one claim and then earns it, step by numbered step. This design borrows that form to argue for a person. The page is a single narrow column in the serif that such papers have always been set in, on paper white, with wide margins. The title is the person's name and the abstract is one sentence about them. Below come the usual numbered parts: axioms, definitions, lemmas, propositions and a main theorem. Each statement is a plain sentence about what the person can do, and each has the word "Proof." beneath it, closed. Opening it shows the evidence as a short list of steps. A proof ends, as proofs do, with a small square, and here that square is drawn in blue pen as if a reader had checked the argument by hand.

## Visual identity

- **Palette:** paper `#fbfaf5`, ink `#1b1b1b`, checking pen blue `#1f3fa6`, margin grey `#8a8780`, citation maroon `#7a1f2b`, highlight `#fff3b8`.
- **Typefaces:** Latin Modern Roman in regular, italic and small capitals for everything. STIX Two Text as the first fallback for wider language coverage.
- **Texture and imagery:** none beyond type and pen. Statements are italic, labels such as "Lemma 3" are bold, and pen marks are SVG strokes with a slightly uneven line. No formulas, Greek letters or chalkboards used as decoration.

## Layout and navigation

One column, 34em wide, centred. Every "Proof." line is a control that opens its steps in place and pushes the rest of the paper down; opening is the only thing a visitor needs to do. Citations inside a proof, such as "by Lemma 2", open that lemma where it stands and scroll to it. On a 390px phone the column fills the width with 20px margins, and the pen ticks that sit in the margin on a wide screen move inline before each citation.

## Signature interaction

The main theorem can be checked. Its proof reads "by Lemmas 1 to 5", and its closing square starts as a dotted outline. Each time the visitor opens one of the cited lemmas, a pen tick appears beside that citation. When all are ticked, the theorem's square is inked solid. The visitor has verified the claim, not been told it.

## Motion

Pen strokes are the only animation. At the end of an opened proof the square is drawn in four strokes over 400 milliseconds, and a tick takes half that. The authored moment is the last one: the main theorem's square filling in once every lemma has been checked. Opening and closing a proof is immediate.

## Storytelling

Each part of a resume becomes a kind of numbered statement, and the experience is what gets proved.

| Resume part | Appears as |
| :--- | :--- |
| About | Definition 1 and the main theorem, both in the person's own plain words |
| Experience | lemmas, one per job: the statement is the role, the proof is what was done there |
| Projects | propositions, each stating a result and proving it with how it was reached |
| Skills | the Notation section, whose terms are set in italics wherever a proof uses them |
| Education | axioms, accepted without proof, each naming a qualification, place and year |
| Contact | the Correspondence note at the foot, where authors give their address |

## Any person's content

Each job is one lemma. With fifteen jobs the theorem cites the five most recent by number and "the remaining lemmas" as a group, so there are never too many ticks to collect. A proof shows six steps and keeps further ones behind "further steps". One job is fine: the theorem follows "by Lemma 1". With no projects there are no propositions and numbering closes up; a missing education section leaves out the axioms. No photo and no figure appear anywhere. A long name wraps as a centred title, and long statements stay within the column. Right-to-left scripts mirror the column and put the square at the left end of the last line; scripts without italics mark terms with an underline.

## Accessibility and fallback

Proofs are native disclosure elements, so they open with Enter or Space from the keyboard and work without scripts, where only the ticks are lost. Screen readers hear "end of proof" for the square and "Lemma 2 checked" for a tick. Squares and ticks appear already drawn under reduced motion. At 390px the measure narrows but type stays at 17px. Printing the page gives a tidy paper with every proof open.

## Not this

Not Academic Paper, a journal article with an abstract, figures, a contents rail and footnotes that open on hover: that one reports, this one argues a single claim. Not Lab Notebook, the working record, and not Raw Brutalist, a plain index whose rows open. It must never fake rigour with symbols, and never read as a joke at the person's expense.
