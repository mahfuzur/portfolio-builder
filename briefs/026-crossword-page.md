---
id: 026
slug: crossword-page
name: Crossword Page
family: print
origin: new
layout: split
navigation: type
motion: typeon
storytelling: clues
complexity: 3
compute: light
---

# Crossword Page

## Direction

A puzzle page from the back of a newspaper, laid flat. The left half holds a crossword grid, thirteen squares each way. The right half holds the clues in two tight lists, Across and Down. Above both runs a thin header with the person's name as the setter's byline and one human sentence where a puzzle page prints its note to solvers. Every answer is a word from the person's working life: a skill, a town, an employer, a subject studied. One short answer is already pencilled in so the visitor sees how it works. They click a square and type. When a word is complete and correct, its clue opens and the story behind that word is typed out beneath it. Every clue also has a quiet Show button.

## Visual identity

- **Palette:** newsprint `#f2eee3`, ink and black squares `#1b1b19`, active square yellow `#ffe27a`, active word tint `#dbe7f0`, solved green `#2f6b4a`, rule grey `#8c877b`.
- **Typefaces:** Newsreader for the header and the stories; Libre Franklin for clues and square numbers; Patrick Hand in capitals for letters entered in the grid.
- **Texture and imagery:** faint newsprint grain from a noise filter, a ghost of reversed type showing through at 4%, hairline column rules.

## Layout and navigation

Wide screens split in two under a 72px header: the grid on the left, the clue lists on the right. Typing is the way through. Click a square or a clue to select a word, type to fill it, use arrow keys to move, Tab for the next clue and Space to switch direction. On a 390px phone the grid sits on top at full width, the active clue is pinned in a bar beneath it with previous and next arrows, and the lists and opened stories follow below.

## Signature interaction

Completing a word. Its letters turn from pencil grey to green, the clue is struck through and the story appears under it. Words cross, so finishing one gives letters toward another, and skills are placed to cross the jobs that used them. A visitor learns about a job and is handed half the spelling of what the person did there.

## Motion

Stories type on at about forty characters a second. Show writes an answer into its squares one letter every 60ms. The authored moment is on load: the starter answer is pencilled in letter by letter and its story types out, a second and a half in all. Nothing else moves.

## Storytelling

Clues are plain descriptions, never cryptic wordplay.

| Resume part | Appears as |
| :--- | :--- |
| About | The setter's note in the header, and a boxed "About the setter" under the clue lists |
| Experience | Across clues whose answers are employers and towns; each opens to role, years and a paragraph |
| Projects | Down clues whose answers are project names, opening to what was made and what came of it |
| Skills | Short crossing answers, each opening to where that skill was learned and used |
| Education | Clues marked with a small cap symbol; the answer is the subject or the place of study |
| Contact | A "Send your solution to" box at the foot of the page, holding the links |

## Any person's content

A placement routine runs at build time and crosses as many supplied words as it can, three to thirteen letters each, blacking out the rest. The grid carries sixteen answers; with many jobs the newest eight are placed and the others are listed under "Also" as lines that open the same way. A missing section yields no clues of that kind, and with fewer than five usable words the grid shrinks to nine squares. Stories hold 90 words. Long names sit in the header only. No photo is used. Non-Latin scripts take one grapheme per square; right-to-left scripts run Across entries from the right and swap the two halves.

## Accessibility and fallback

The grid is a labelled grid for screen readers ("3 Across, letter 2 of 7") and a polite live region says when a word is correct. Every clue has Check and Show buttons reachable by keyboard, so nothing is locked behind solving. Reduced motion: letters and stories appear at once. On a 390px phone squares are 28px and the clue bar's arrows 44px. With scripts off, the page is a list of clues with answers and stories printed.

## Not this

Not Classified Ads, another dense newspaper page, but one that is filtered and read with nothing to solve. Not Console or Teletext, where typing issues commands or page numbers; here letters fill squares and words cross. Unlike Chess Record, there is no fixed sequence: any answer can come first. A story that stays locked because the visitor cannot spell is a failure of this design.
