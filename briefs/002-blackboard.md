---
id: 002
slug: blackboard
name: Blackboard
family: craft
origin: built
layout: scenes
navigation: draw
motion: inkdraw
storytelling: lessons
complexity: 3
compute: medium
---

# Blackboard

## Direction

A single slate board in an oak frame fills the window, with a chalk tray along its bottom edge. Nothing is typeset as a heading: titles are handwriting that appears stroke by stroke, the way a teacher writes while talking, and small diagrams are drawn in the order a hand would make them. The opening board says hello in blue chalk, writes the person's name large across two lines, underlines it with one yellow swash and adds a sentence about them in a plain reading face. Scrolling brings a felt eraser across, leaving a grey ghost of the old lesson beneath the new one. The four sticks of chalk and the eraser in the tray really work, so a visitor can annotate the board, wipe it clean and ask for it to be written again.

## Visual identity

- **Palette:** slate ground `#1b2924`, chalk white `#f3f0e4` for writing, yellow `#f4d46a` for dates, ticks and links, blue `#98cae0` for asides and margin notes, pink `#f3a49c` for corrections and the visitor's fourth stick, oak `#8a5a34` for the frame and tray.
- **Typefaces:** Schoolbell for everything handwritten, traced as strokes on a canvas. Andika for longer reading text, clear at small sizes on a dark ground.
- **Texture and imagery:** cloudy smears from earlier wiping, chalk lines with a grainy edge, dust that gathers as crumbs in the tray. Every diagram is a function of its box, so a narrow board composes it again.

## Layout and navigation

Each lesson is one full-height scene on the same board. Frame and tray stay fixed while the writing between them is wiped and replaced, and a thin rail at the top jumps to any lesson. With a mouse the white chalk is already in the hand, so dragging anywhere draws. On a 390px phone that would block scrolling: the chalk waits in the tray until tapped, and a second tap gives scrolling back. There the career line runs downward.

## Signature interaction

Drawing on the board. The visitor picks a colour, writes in the margins, circles a word, or takes the eraser to the teacher's own handwriting, after which a "Write it again" button appears in the tray. Marks stay in the browser, and the last board can be saved as an image.

## Motion

Handwriting is traced along the strokes of each letter, a third of a second for a greeting and about one for a heading. Figures arrive mark by mark, outline first. Between lessons the eraser crosses in two or three passes. The authored moment is the name being written on arrival, nearly three seconds of it, finished by the yellow swash.

## Storytelling

Every resume part is a lesson.

| Resume part | Appears as |
| :--- | :--- |
| About | The greeting board, then one large chalk question with a handwritten answer |
| Experience | A chalk line with a stop per job, dates in yellow, a small marker travelling along it |
| Projects | Worked examples: a small diagram, a title, and two sentences on the situation and the response |
| Skills | A glossary down the side of the projects board, yellow term then white list |
| Education | The earliest stops on the career line, each under a small drawn cap |
| Contact | The closing board, "Your turn.", every link written large and underlined |

## Any person's content

The career line divides by the number of stops and wraps to a second row beyond six. With many projects, six worked examples are shown and the rest continue on a further board. Diagrams come from a library of twenty generic chalk figures (checklist, stacked blocks, magnifier, scales, map pin). An item may name its figure; otherwise its title is matched against each figure's keywords, with a numbered box as fallback. A hobby figure in the life lesson is chosen likewise. Handwritten answers drop through three sizes, then switch to the reading face past 220 characters. A long name takes one word per line. Nobody's photo is needed. An empty lesson is never written and leaves the rail. For right-to-left and non-Latin scripts, stroke tracing gives way to a chalk wipe in the reading direction over a Noto face.

## Accessibility and fallback

All words are real text in headed sections; the canvases that draw them are hidden from screen readers. With reduced motion the board is already written and no eraser passes. Rail and tray work from the keyboard, Escape puts the chalk down, and nothing depends on drawing. At 390px tray buttons are 44px. Without scripts the fully written board shows.

## Not this

Sketchbook is the nearest relative, but that is pencil on paper pages that turn and are never wiped. Graffiti Wall also hands over a drawing tool, yet nothing on that wall is taught in order. A chalk font on a dark background, with no act of writing, would miss the point.
