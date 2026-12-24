---
id: 087
slug: plain-text
name: Plain Text
family: screen
origin: draft
layout: column
navigation: open
motion: morph
storytelling: notes
complexity: 1
compute: light
---

# Plain Text

## Direction

Almost nothing is here, and that is the design. A single narrow column of serif text sits on warm white with wide margins and no rules, boxes, icons or colour. It begins with the person's name, set no larger than a heading in a book, and one sentence about them. Below is a list of notes, each a title and a quiet date: a note on why they do their work, one for each place they have worked, a few on things they made, one on what they know, one on where they studied, one on how to write to them. A row lifts a hair's breadth under the pointer. Choose a title and the list gives way to that note, set as a page of prose.

## Visual identity

- **Palette:** paper `#fbfaf7`, ink `#1a1a18`, quiet grey `#8a877f` for dates, hover tint `#f1eee6`, visited `#5b5a55`.
- **Typefaces:** Literata alone, roman and italic, at 19px with a 1.6 line height. Titles are the same size as body text in a heavier weight.
- **Texture and imagery:** none at all. No images, dividers or decoration. Space does the work: 96px above the name, 48px between groups of notes, a measure of 62 characters.

## Layout and navigation

One column, 34em wide, left-aligned within a centred block. The list of notes is the home view. Clicking a title opens the note in place: the list recedes and the note occupies the same column, with "Notes" as a plain link above it and the title of the next note at its foot. Each note has its own address. A 390px phone gets the same column with 20px margins and nothing rearranged.

## Signature interaction

The title you click is the heading you read. Its letters do not disappear and reappear; the same words travel from their row to the top of the column and settle there while the body arrives beneath. At the foot of a note, the next title makes the same journey upward. Reading feels like one sheet continuing.

## Motion

A single morph. The chosen title moves and reweights from list row to heading over 350 milliseconds while the other rows thin out and the note's paragraphs take their place; going back reverses it exactly. On hover a row rises one pixel and takes the tint. The authored moment is that first title travelling, and there is no other.

## Storytelling

The resume is rewritten as a handful of first-person notes.

| Resume part | Appears as |
| :--- | :--- |
| About | The first note, "Why I do this work", a few paragraphs in the first person |
| Experience | One note per job, titled with the role and place, dated by its years |
| Projects | Notes under a small "Made" label, each telling one project as a short story |
| Skills | A single note, "What I know how to do", written as sentences grouped by area |
| Education | A note titled "Where I studied", with years in the quiet grey |
| Contact | The last note, "Write to me", plus a line of links under the name |

## Any person's content

The list is whatever notes exist. A missing section means that note is absent and nothing marks the gap; with About alone, the page is a name, a sentence and one note, which suits the design. Many notes, twenty or more, stay in one list grouped under small labels, newest first, with no paging. No photo appears and none is wanted. A long name wraps like any other line; long titles wrap to two lines and travel as a block. Right-to-left scripts align the column right, and non-Latin scripts use the matching Noto Serif at the same measure.

## Accessibility and fallback

With reduced motion the note replaces the list at once. Titles are ordinary links, so keyboard, focus order and the back button behave as on any web page, and focus moves to the note's heading when it opens. Screen readers get a heading, a list and articles. Contrast is 16 to 1. At 390px text stays 18px with 48px between rows. Each note is a real page, so with scripts off every link still works.

## Not this

Red Rule Weekly has the voice of print: red rules, numbered leaders and essays stacked down a scroll. Raw Brutalist shows its structure with borders, blue links and a table index. Minimal Vintage has a palette and an archive framing. This has none of those. The day it gains a sidebar, a card, an icon or a second typeface, it is a different design.
