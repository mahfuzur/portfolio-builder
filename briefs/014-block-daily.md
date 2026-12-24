---
id: 014
slug: block-daily
name: Block Daily
family: print
origin: draft
layout: grid
navigation: tabs
motion: snap
storytelling: sections
complexity: 2
compute: light
---

# Block Daily

## Direction

A compact modern daily built out of solid colour. Rectangular blocks butt against each other with no gaps, shadows or rounded corners: a tall block of deep blue holding the person's name in heavy sans capitals with a sentence in white serif, a white square with a headline and standfirst, a yellow strip of short items, a black block for the index. Along the top edge is a row of section tabs, Profile, Work, Projects, Skills, Background, and every tab owns a colour. Choose one and the page snaps. Blocks jump to a new arrangement in one step, the lead colour changes and a different set of stories fills them, as when you pull a new section out of a paper whose designers love big type and flat ink.

## Visual identity

- **Palette:** ink `#121212`, paper `#fafafa`, blue `#0b4ea2` for Profile, red `#d6332a` for Work, yellow `#ffc400` for Projects, green `#177a40` for Skills and Background.
- **Typefaces:** Archivo Black for headlines and tabs, Archivo for kickers and labels, Merriweather for standfirsts and story text.
- **Texture and imagery:** flat colour only. A 4px black keyline separates white blocks from each other. The only graphic devices are a quarter circle and a diagonal cut, used at block corners, and an optional giant initial cropped by its block.

## Layout and navigation

A grid of twelve columns and six rows fills the window under the tabs, and blocks span whole cells: the lead takes six by four, secondaries three by two. Each section has its own page plan. Longer sections continue below in the same modules. The tabs stay fixed at the top and are the only navigation; arrow keys move along them and the number keys pick one directly. A block's "Read on" widens it to the full row. On a 390px phone the five tabs share the width as one-word labels 44px tall, and the grid drops to two columns with the lead across both.

## Signature interaction

Changing section and seeing the page plan itself again. Blocks keep their identity, so the index block that sat bottom right may now stand in the first column, but they arrive at once with no travel. Each section feels like its own edition with its own front.

## Motion

Nothing eases. A tab change repositions every block in a single frame and floods the new colour in the next, with keylines flashing black for one frame between. "Read on" widens a block the same way. The authored moment is the first load, when blocks snap into place one after another in reading order, sixty milliseconds apart.

## Storytelling

The resume is divided into newspaper sections.

| Resume part | Appears as |
| :--- | :--- |
| About | Profile: the name block, a standfirst, and a strip of short items written as sentences |
| Experience | Work: a lead story for the current job and smaller blocks for earlier ones, years as kicker |
| Projects | Projects: equal square blocks, each a headline and one sentence of result |
| Skills | Skills: a block per family, set as a tight word list in large type |
| Education | Background: a strip of short dated items |
| Contact | The black index block, present in every section, with the links |

## Any person's content

Page plans exist for one to seven stories. Past seven, when a section has many items, the extra ones run as a headline list in a "More" block that widens when opened. A section with one item gets a single lead block and lets its colour fill the remaining cells. An empty section has no tab, and colours are handed out again in order. Headlines step down a five-size scale to fit their block, stop at 20px, and then cut at three lines with the full text shown on "Read on". A long name breaks one word to a line. No photo is used, because colour is the image. Right-to-left scripts mirror the grid and start the tabs on the right; non-Latin headlines use Noto Sans Black.

## Accessibility and fallback

The tabs are a true tab list, operable by keyboard with arrow, Home and End keys, and each panel is labelled for screen readers. Text is white on blue, red and green and ink on yellow, all above 4.5 to 1. Reduced motion removes the opening stagger; the snap itself is already instant. At 390px the two-column plan applies. Without scripts every section is stacked under its coloured heading.

## Not this

Not Swiss Grid, a strict scrolling grid with one signal colour and numbered sections. Not Bento Grid, with rounded tiles the visitor rearranges. Not De Stijl Cells, a composition of lines whose cells expand. Gaps, shadows and rounded cards have no place in it.
