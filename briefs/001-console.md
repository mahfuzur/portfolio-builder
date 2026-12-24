---
id: 001
slug: console
name: Console
family: screen
origin: built
layout: terminal
navigation: type
motion: typeon
storytelling: commands
complexity: 1
compute: light
---

# Console

## Direction

The whole site is a terminal window on a near-black screen, and the visitor is at the prompt. Nothing is laid out as a page. The first screen has already run two commands for them: one prints the person's name in large bold monospace with a single human sentence, the next prints a short answer about who they are and lists what else can be asked. From there the visitor types, or taps a chip, and each command prints its answer underneath like a conversation that keeps its history. It feels like being handed someone's machine for a minute. Green prompt marks, amber for things that can be opened, grey for quiet notes, and a second theme that turns the screen into cream paper.

## Visual identity

- **Palette:** ground `#0d1110`, text `#d7ddd8`, strong text `#f2f5f2`, prompt green `#8fd694`, link amber `#e8c37a`, quiet grey `#9aa69d`.
- **Typefaces:** JetBrains Mono for everything, at 400 and 700. The name is the same face at five times the size.
- **Texture and imagery:** none. No images, icons or borders beyond a single rule above the prompt. Emphasis comes from weight, colour and blank lines.

## Layout and navigation

One column of printed output, 920px at most, with the prompt always last. On a wide screen the visitor types commands and uses the up arrow for history and Tab to complete. A palette opens with Ctrl K and filters commands as you type. On a 390px phone the keyboard stays closed until asked for, and a row of 44px chips under the prompt runs the main commands with one tap. Command names inside any answer are tappable too.

## Signature interaction

Typing a command and getting an answer. Unknown commands get a polite "not found, try help", common guesses such as `ls`, `cv` and `me` are quietly understood, and `theme` flips the whole screen from dark to paper. The visitor learns the person by asking, in whatever order they like.

## Motion

On first load the two starting commands type themselves, about six characters a step, and their answers rise a few pixels into place. That is the one authored moment. Later answers appear with a short rise and the view scrolls to the top of the new answer. The palette springs open. Nothing loops.

## Storytelling

Each resume part is a command with a plain-language answer.

| Resume part | Appears as |
| :--- | :--- |
| About | `about` prints why they do this work and a line about life away from it |
| Experience | `story` prints the path so far as a short list, oldest first |
| Projects | `work` lists projects as folders, and `open <name>` prints one story |
| Skills | `stack` prints a small two-column table grouped by area |
| Education | a row inside `story`, or `resume` for the compact history |
| Contact | `contact` prints labelled links to the person's profiles |

## Any person's content

Commands are generated from whatever the person supplies, so a missing section simply has no command and is absent from the help list. One job prints as one line, and fifteen print as a list that the chips still fit beside. With many projects, `work` shows the first eight and offers `work all`. No photo is ever needed. A long name wraps inside the heading and scales down by viewport width, and long paragraphs wrap at 68 characters. Right-to-left and non-Latin scripts print in a fallback monospace with the prompt mirrored to the right.

## Accessibility and fallback

All content is real text in the page before any script runs, so with scripts off the two starting answers and a plain list of links still show. With reduced motion nothing types or rises. Every command is reachable by keyboard and by the chips, focus is always visible, and new output is announced to screen readers through a polite live region. At 390px there is no sideways scroll and tap targets are 44px.

## Not this

Not Boot Screen, which is a fixed menu system moved through with arrow keys, and not Text Adventure, which tells a branching story in rooms. Unlike Code Editor it has no files, tabs or syntax colour. It must never become a fake hacker screen with scrolling green code, and never a resume pasted into a terminal.
