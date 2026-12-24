---
id: 082
slug: boot-screen
name: Boot Screen
family: screen
origin: draft
layout: terminal
navigation: arrows
motion: scanline
storytelling: menus
complexity: 1
compute: light
---

# Boot Screen

## Direction

Before any operating system loads, a computer shows a setup screen, and this one belongs to a person. A cathode-ray monitor fills the view, its glass slightly curved, its picture a fixed grid of eighty by twenty-five characters in white on deep blue with grey panels. Power-on comes first: a short self-test prints the person's name, one sentence about them, and an invitation to press any key. Then the setup utility appears. A bar of menus runs across the top, a list of settings fills the left two thirds, and a help box on the right explains whichever row is highlighted. There is no pointer on screen and no free typing. Arrow keys move, Enter goes in, Escape comes out, and a legend on the bottom row says so.

## Visual identity

- **Palette:** screen blue `#10309a`, panel grey `#aeb3bd`, text white `#f3f5f9`, highlight yellow `#f2d34b`, bezel black `#0b0c10`, dimmed blue `#7f95d6` for unavailable rows.
- **Typefaces:** VT323 for every character on the tube and nothing else. Box-drawing characters make all the borders.
- **Texture and imagery:** thin horizontal scanlines at 3px pitch, a faint bloom around bright text, darkened corners and a dark plastic bezel drawn in CSS. No vendor name, logo or energy badge appears in the self-test.

## Layout and navigation

The screen is a character grid, not a page: every element sits on a cell. Left and right switch between six menus, up and down move the highlight bar through that menu's rows, Enter opens a row into a sub-screen and Escape returns. The help box always occupies the right third. On a 390px phone the grid drops to forty columns, the help box moves below the list, and a pad of four arrows with Enter and Escape sits under the tube at 48px a key.

## Signature interaction

The help box. Setup rows are terse, as they should be: "Current role [Teacher]". Move the bar onto one and the help box answers in the person's own words, explaining what that setting means in their life. The visitor learns to read the left side for facts and the right side for the human.

## Motion

A scanline redraw. When a menu changes, the new screen paints from the top row to the bottom in about 150 milliseconds behind a bright line, and a faint refresh bar rolls down the tube every eight seconds. The authored moment is power-on: a white horizontal line opens vertically into the picture, and the self-test prints line by line.

## Storytelling

Setup menus carry the resume as rows and values.

| Resume part | Appears as |
| :--- | :--- |
| About | The "Main" menu: name, current role and location as fields explained in the help box |
| Experience | The "Career" menu: one row per job; Enter opens a sub-screen of its details |
| Projects | The "Works" menu: one row per project with a status field such as [Finished] |
| Skills | The "Abilities" menu: grouped rows, each group opening to its list |
| Education | The "Training" menu: one row per course or qualification with its year |
| Contact | The "Exit" menu: "Exit and write an email", "Exit to profile" and the other links |

## Any person's content

Menus are created only for sections with content; a missing one leaves a shorter bar, and "Exit" is always last. A menu shows sixteen rows, so many jobs, fifteen or thirty, scroll within the list with a marker at the edge. No photo is involved. A long value is cut at the bracket and shown whole in the help box, which pages when its text is long. A long name wraps on the self-test. Right-to-left scripts flip the screen so the help box sits left, and non-Latin scripts switch the tube to a monospaced Noto face.

## Accessibility and fallback

With reduced motion the redraw, refresh bar and power-on are removed and scanlines stay static. It is keyboard-first by nature, and the legend lists every key. Under the grid is a real structure of tabs and lists with each help text linked as a description, so screen readers read "Career, row 2 of 6" and then the explanation. At 390px the on-screen pad and tappable rows replace the keys. Should scripts not run, each menu prints as a heading with its rows and help texts.

## Not this

Console lets the visitor type free commands at a prompt and keeps the output; here nothing is typed and the screen is fixed. Teletext is keyed by page number and drawn in eight colours with block graphics. Monoline Dark is arrow-driven too, but it is a modern list, not a character grid on a glowing tube. No real manufacturer's name may appear.
