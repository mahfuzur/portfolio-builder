---
id: 125
slug: periodic-table
name: Periodic Table
family: science
origin: draft
layout: grid
navigation: hover
motion: glow
storytelling: elements
complexity: 2
compute: light
---

# Periodic Table

## Direction

A classroom wall chart, redrawn for one human being. The familiar stepped outline is there, tall columns at the edges and a wide block between, and it leaves the same notch along the top that every such chart has. In that notch, where a printed chart puts its title, is the person's name, and beside it one sentence about them and a single enlarged sample cell that explains how to read the rest. Each cell is something they are made of: a skill, a tool, a habit of mind. It carries a symbol of one or two letters, a number that records the order in which it was acquired, a name and one line of properties. Families share a colour. Pass the pointer over a cell and it lights like a gas in a tube.

## Visual identity

- **Palette:** chart black `#101216`, cell line `#3a3f4a`, text `#e9ecf1`, family rose `#ff6f91`, family cyan `#45c8e6`, family amber `#ffb84d`.
- **Typefaces:** Sora for symbols and names, Inconsolata for numbers and property lines, Bitter for longer text in the key panel.
- **Texture and imagery:** thin ruled cells on a matt ground. Unlit cells show their family colour only as a two-pixel bar along the top edge, solid or dashed, so three colours mark six families. Lit cells gain a soft outer glow in that colour. No atoms or flasks.

## Layout and navigation

Cells are 64px on a wide screen in eighteen columns. The notch holds the name, the sentence and the key panel; two detached rows below the main block, as on a real chart, hold jobs and projects. Hovering a cell fills the key panel with its details. Clicking pins it. On a 390px phone the chart is regrouped into one block per family, four cells across at 84px, with the key panel fixed along the bottom and filled by a tap.

## Signature interaction

Hovering shows bonds. When a cell lights, every cell that was used with it lights more faintly, and so do the jobs and projects in the detached rows where the two met. The visitor learns what the person knows and also what they reach for together.

## Motion

Only light moves. A cell warms to full glow in 150 milliseconds and cools over 400 after the pointer leaves, so a trail lingers behind a sweeping hand. Bonded cells glow at a third of that strength. The authored moment is the first load, when the cells light once in the order of their numbers.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The title notch: name, sentence, and the enlarged sample cell with the paragraph beside it |
| Experience | The first detached row, one cell for each job, its symbol made from the employer's name |
| Projects | The second detached row, each project a cell bonded to the skills it used |
| Skills | The main block: each skill a cell, grouped by family, numbered in the order learned |
| Education | The top row of the block, the lightest elements, tagged with where they were learned |
| Contact | The legend box under the chart, where the colour key sits beside the links |

## Any person's content

The outline scales with the count. Twelve skills make a narrow chart of four rows, and many, up to ninety, fill the full shape; beyond that the smallest family folds into a single cell that opens a list. Generated symbols are checked so no two clash. Six families is the limit and others merge under "other". A detached row holds eighteen cells and wraps to a second for fifteen jobs and more. A missing section draws no row. No photo is used. A long name runs across the full notch and then takes two lines; cell names cut off at twelve characters and are whole in the key panel. Right-to-left scripts mirror the chart and take symbols from the first letters of that script.

## Accessibility and fallback

Underneath, the chart is a set of lists, one for each family, and screen readers hear a cell as "symbol, name, family, learned at". Keyboard users move through cells with the arrow keys, pin with Enter, and Tab into the key panel. Family is never shown by colour alone: each has a corner glyph as well. With reduced motion cells switch on without warming or trailing. On a 390px phone taps replace hover. Without scripts the page is the family lists with each cell's details written out.

## Not this

Not Honeycomb, where hexagonal cells fill up as sections are read. Not Character Sheet, a role-playing record of attributes and quests. Nothing here is rated: the number in a cell is an order, never a score. It must never fake real chemistry, with atomic weights or real element symbols standing in for skills.
