---
id: 081
slug: kanban-board
name: Kanban Board
family: screen
origin: new
layout: panels
navigation: arrange
motion: snap
storytelling: cards
complexity: 2
compute: light
---

# Kanban Board

## Direction

A working board, pale and practical, the kind a team keeps on the wall. Three columns stand side by side, headed Then, Now and Next, and in them sit white cards with a coloured strip along the top edge. The board's header carries the person's name and a sentence about them; pinned first in the Now column is a card where they introduce themselves. Past jobs and finished projects fill Then, current work sits in Now, and Next holds what they hope to do and how to reach them. Small coloured labels on each card name the skills it used. Cards can be picked up. A fourth, empty column on the right, headed Your picks, waits for whichever cards the visitor decides are worth keeping.

## Visual identity

- **Palette:** board `#e7ebe4`, card `#ffffff`, ink `#1f262b`, work blue `#3a6fd8`, project coral `#e0664a`, study moss `#6f9a4b`.
- **Typefaces:** Public Sans for card text and headers; Overpass Mono for dates and card numbers.
- **Texture and imagery:** columns are shallow trays one shade darker than the board, cards have a 1px edge and a 2px drop shadow, labels are solid pills. No avatars and no icons beyond a grip mark. Nothing is borrowed from a real task-tracking product.

## Layout and navigation

Columns are panels of equal width with their own scroll. The main act is arranging: drag a card within a column to reorder it, or across to Your picks. A switch in the header regroups the whole board by time, by kind (Work, Projects, Study) or by skill area, and cards move to their new columns. Clicking a card unfolds its story inside the card. On a 390px phone one column fills the screen with the next peeking in, columns swipe sideways, and each card has a "move to" button in place of dragging.

## Signature interaction

Your picks. Any card dragged into the fourth column stays there, in the visitor's order, and a button at the column's foot turns the picks into a one-page summary to print or share by link. A hiring manager builds their own short version of the person from the parts that matter to them.

## Motion

Everything snaps. A dragged card follows the pointer, but on release it jumps into the nearest slot and the cards below shift down one slot in a single step. Regrouping sends each card straight to its new column with no flight path. The authored moment: at load the cards sit in one stack and snap out to their columns in date order within a second.

## Storytelling

Each piece of the resume is a card in a column.

| Resume part | Appears as |
| :--- | :--- |
| About | A pinned card at the head of Now, written in the first person |
| Experience | One card per job: past roles in Then, the current one in Now |
| Projects | Cards with a coral strip, filed in Then or Now by whether they are finished |
| Skills | Coloured labels on every card, with a legend that highlights a label's cards |
| Education | Cards with a moss strip at the bottom of Then |
| Contact | A card at the head of Next holding the links, beside what the person wants next |

## Any person's content

Columns never disappear, but an empty one shows a single quiet line in place of cards, and grouping by kind hides a kind with none. Each column shows eight cards and then a "show older" row, so a dozen or twenty jobs do not bury the rest. Labels are capped at four per card with a plus count. Cards carry no photo or avatar. Titles that run long wrap to three lines, and the story inside is not limited. In right-to-left scripts the column order reverses so Then sits on the right, and non-Latin text uses the system face at the same size.

## Accessibility and fallback

Reduced motion keeps the snaps, which are already instant, and drops the opening deal. Dragging is never required: with a card focused, the keyboard moves it with M followed by arrow keys, and every move is announced to screen readers as "moved to Your picks, position 2". Columns are labelled lists and cards are list items with buttons. At 390px the move menu replaces drag and targets are 44px. Without scripts the board prints as three headed lists.

## Not this

Sticky Wall is the nearest neighbour: a free canvas of loose notes that can go anywhere, where these cards live in ordered slots inside columns. Bento Grid has tiles of different sizes that morph open, and Control Panel has charts and counters. Keep it from looking like a named task tool, and from turning a life into tickets with priorities and due dates.
