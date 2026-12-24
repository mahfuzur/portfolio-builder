---
id: 053
slug: de-stijl-cells
name: De Stijl Cells
family: movement
origin: new
layout: bento
navigation: open
motion: snap
storytelling: cells
complexity: 2
compute: light
---

# De Stijl Cells

## Direction

The screen is one flat composition and it does not scroll. Heavy black lines run edge to edge, horizontal and vertical only, and divide an off-white field into rectangles of unequal size. A few are filled with pure red, blue or yellow; most stay white or pale grey. Nothing is centred, yet the whole balances, the way a large red plane low on the left is answered by a small yellow one high on the right. The widest white rectangle holds the person's name in plain geometric capitals with a single sentence about them. Every other coloured cell is a section, labelled by one word in its corner. No curves, shadows, icons or pictures. Opening a cell forces the whole arrangement to find a new balance around it.

## Visual identity

- **Palette:** field white `#f7f5ee`, line black `#111111`, red `#d62a1e`, blue `#1b4a9c`, yellow `#f3c613`, rest grey `#dcdcd6` for cells that hold nothing.
- **Typefaces:** Jost in capitals for the name and cell labels. Public Sans for reading text inside an open cell.
- **Texture and imagery:** none. Flat fills, lines 10px thick on a wide screen and 6px on a phone, square corners everywhere. The composition itself is the only image.

## Layout and navigation

A grid of twelve columns by eight rows fills the viewport. Cells span several tracks each: name, Experience in red, Projects in blue, Skills in yellow, Education in grey, Contact in white, plus one or two blank rectangles kept for balance. A click or tap opens a cell to about 70 percent of the grid; the others shrink to slivers that keep their colour and label and can still be chosen. Open content scrolls inside its cell. At 390px the grid is four columns by ten rows, and an open cell takes everything except a 56px strip of slivers along the bottom.

## Signature interaction

The resting composition is drawn from the content. Each cell's area follows how much its section holds, so a long career gives a broad red plane and a short one a narrow bar, and no two people get the same picture. Opening and closing cells shows the visitor those proportions shifting against each other.

## Motion

Lines move in three hard jumps of 60ms each with no easing, like blocks pushed along a board, and text appears only once they have landed. One moment is authored, the first paint: black lines are laid down one at a time, verticals first, then red, blue and yellow drop into their cells, then the name.

## Storytelling

A coloured cell for each part, opened in place.

| Resume part | Appears as |
| :--- | :--- |
| About | The widest white cell: name and sentence; opened, a paragraph in two columns |
| Experience | The red cell; opened, each job is a row ruled in thin black, years narrow, role wide |
| Projects | The blue cell; opened, it subdivides into smaller rectangles, one per project |
| Skills | The yellow cell; opened, skills sit as single words in thin-ruled boxes by area |
| Education | The grey cell, with each qualification as a two-line row |
| Contact | A small white cell at the lower corner that opens to links set in capitals |

## Any person's content

Cell areas follow content but stay between a twelfth and a third of the grid, so one job or fifteen both give a readable red cell. With many jobs the open cell scrolls; project rectangles are capped at twelve and the last becomes "all work", listing the rest as rows. A missing section is not removed: its cell stays as a blank grey rectangle without a label, because the composition needs rest. No photo is used anywhere. A long name wraps to three lines and its cell claims an extra row. Right-to-left scripts mirror the whole composition and move labels to the opposite corner; non-Latin scripts use a heavy Noto Sans in place of Jost.

## Accessibility and fallback

Cells are buttons that report expanded or collapsed, and Escape closes the open one. Keyboard focus follows reading order, not screen position. Screen readers get each open cell as a named region. Text is white on red and blue and black on yellow. With reduced motion the grid changes in a single step. At 390px every sliver is at least 44px on its short side. If scripts fail, a static composition is followed by the sections as plain headed blocks.

## Not this

Bento Grid is the obvious cousin, but its soft rounded tiles are dragged to new positions, while these hard-edged cells stay put and only change proportion. Bauhaus Shapes uses circles and triangles that are picked up and turned; Swiss Grid is a scrolling typographic system. No actual painting is ever reproduced: every composition is generated.
