---
id: 104
slug: visual-novel
name: Visual Novel
family: game
origin: new
layout: scenes
navigation: choose
motion: fade
storytelling: scenes
complexity: 2
compute: light
---

# Visual Novel

## Direction

Each screen is a painted backdrop with a text box across its lower third, the convention of illustrated interactive fiction. The opening backdrop is a doorway at dusk in flat gouache colour with one lit window. In the text box a name tag carries the person's name, and their first line follows, spoken in the first person: a single sentence about who they are, then a pause. Lines arrive one sentence at a time and the visitor clicks for the next. Every few lines the box offers two to four questions, what do you do all day, how did you get here, what have you made, and the one chosen moves the story to another place: a workplace, a classroom, a table at night. Nobody is drawn. The person is a voice, and the places are theirs.

## Visual identity

- **Palette:** dusk indigo `#2b2d5b`, window light `#f2b866`, text box `#1a1a2e`, text `#f5f1e8`, chosen question coral `#ef7d6b`, backdrop sage `#7fa58d`.
- **Typefaces:** Alegreya for spoken lines, Alegreya Sans SC for the name tag, Sometype Mono for the place label in the top corner.
- **Texture and imagery:** six built-in places, each a stack of flat shapes with roughened brush edges: doorway, workplace, study room, work table, street, night window. A time-of-day tint shifts each one. No characters, no faces.

## Layout and navigation

One scene fills the screen at a time. The text box takes the bottom 30 percent with the name tag on its top edge; a log button and a contents button sit top right. Clicking, Space or Enter brings the next line. Questions appear as a column of buttons above the box. On a 390px phone the backdrop crops to its centre, the box grows to 42 percent, and questions stack at full width, 48px each.

## Signature interaction

Asking. The choices are written in the visitor's voice, and each answer is the person speaking back. A question already asked keeps a small tick and stays available. When every question has been put, a last one appears, "that's all I wanted to know", and it leads to the closing scene. The visitor has held a short conversation and decided its order.

## Motion

Nothing types and nothing slides. Backdrops dissolve into each other over 600 milliseconds through the dusk colour. A line fades up whole. Questions fade in one after another, 80 milliseconds apart. The authored moment is the opening: black, then the window in the doorway lights, then the name tag appears, then the first line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The doorway scene: three to five opening lines, then the first set of questions |
| Experience | A workplace scene for each job, with lines on where it was, what they did and what it taught |
| Projects | The work table scene, where each project is an object that can be asked about |
| Skills | The answer to "what are you good at?", shown as a short spoken list in grouped lines |
| Education | The study room scene, with one line for each qualification |
| Contact | The doorway again at night, where the questions are replaced by links |

## Any person's content

A scene holds eight lines of up to 140 characters; long paragraphs are split at sentence ends automatically, so nobody has to rewrite their text. One job is one workplace scene. With many jobs, "where have you worked?" offers the latest four and an "earlier than that" choice leading to the next four. A missing section's question is never offered, and with no projects the work table is absent. No photo or portrait is wanted, by design. A long name widens the name tag to the full box and wraps to two lines. For right-to-left scripts the box mirrors, the tag moves to the right and questions align right; non-Latin scripts use fallback faces at the same size.

## Accessibility and fallback

With reduced motion scenes and lines change by a plain cut. Everything works from the keyboard: Space or Enter for the next line, number keys or Tab for a question, L for the log. The text box is a polite live region for screen readers, each backdrop has a one-line description, and questions are buttons in a group labelled "ask". At 390px all targets are 48px. Without scripts the page is a headed transcript: each question as a heading, its answer as paragraphs.

## Not this

Not Chat Thread, which is a messaging screen of typed bubbles with no sense of place. Not Text Adventure, where rooms exist only as typed description and the visitor examines objects and picks exits. It must never gain a drawn character with moods, or hide part of the resume behind a "correct" answer.
