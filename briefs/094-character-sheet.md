---
id: 094
slug: character-sheet
name: Character Sheet
family: game
origin: new
layout: panels
navigation: hover
motion: counter
storytelling: quests
complexity: 2
compute: light
---

# Character Sheet

## Direction

A sheet of paper lies on a desk, the printed form that players of tabletop adventures fill in by hand, and somebody has filled this one in with their real life. Form lines and box labels are printed in dark teal; every entry is pencilled. Across the top a name plate gives the person's name, their present title in the box marked Class, and one sentence on the line marked Motto. Beneath are panels: attributes, an inventory of tools in a grid of slots, a quest log of projects with ticked objectives, a list of posts held, a box for background, and a tally of experience in a row of digit windows. Rest the pointer on any pencilled entry and a notes panel at the side explains it in full.

## Visual identity

- **Palette:** sheet `#f4efe2`, form teal `#2f6f73`, pencil `#3b3b3f`, eraser red `#c2452f` for ticks and marks, highlighter `#f1d77a` for the hovered entry, desk `#d8cfbb`.
- **Typefaces:** Alegreya Sans SC for printed labels; Patrick Hand for pencilled entries; Alegreya for the notes panel.
- **Texture and imagery:** paper grain, a fold line across the middle, faint smudges where figures were rubbed out. Inventory items are small pencil line drawings from a set of forty (pen, stethoscope, spanner, ledger). No dice art, monsters or any published game's sheet layout.

## Layout and navigation

The sheet is a set of bordered panels in three columns, 1100px wide, with the notes panel fixed to its right. Hovering an entry highlights it and fills the notes panel; a click pins it so the pointer can travel to the text. On a 390px phone the panels stack in one column, starting with the name plate, posts held and quest log, and a tap opens the note directly beneath the entry tapped.

## Signature interaction

The experience tally. Hover a post in the list and the digit windows roll to the months of work completed by the end of that post; move up the list and they climb, move down and they fall. The figure is counted from the person's own dates, one point a month.

## Motion

Counters roll. Each digit window turns like a small drum, units fastest, settling within 600 milliseconds, and attribute boxes roll the same way when a different period is hovered. Nothing else moves apart from the highlighter band sliding to the hovered line. The authored moment is the first load, when the tally rolls from nought to the full total as the posts are pencilled in.

## Storytelling

Projects are quests, and everything else is a box on the form.

| Resume part | Appears as |
| :--- | :--- |
| About | The name plate: name, Class, Motto, and a Background box with the person's account |
| Experience | "Posts held": one line per job, each adding its months to the experience tally |
| Projects | The quest log: one quest per project with objectives ticked and an outcome line |
| Skills | Attributes for skill areas, valued by how many posts and quests used them |
| Education | "Training": courses and qualifications listed in the Background panel |
| Contact | A "Send a message" box at the foot of the sheet, holding the links |

## Any person's content

Every figure is a count from the person's data; nothing is rated or rolled. A panel with nothing to hold is removed and the rest reflow, so a missing quest log leaves no blank box. Posts held shows ten lines and many more continue on a second sheet tucked behind, reached by its corner. Inventory has twelve slots and attributes six, with extra skill areas merged as "other". No photo is used: the portrait box found on such sheets is left out. A long name is written smaller across the plate. Right-to-left scripts mirror the columns, and non-Latin entries use a Noto face in pencil grey.

## Accessibility and fallback

With reduced motion digits change at once. Hover is never the only way: each entry is a button reachable by keyboard that fills the notes panel on focus, and on touch a tap does the same. Screen readers hear each entry with its note attached, and the tally as a sentence such as "74 months of experience by the end of this post". At 390px panels are full width. The no-script page is the sheet with notes printed under each entry.

## Not this

Fantasy Codex is a book of painted scenes read through tabs; this is one flat form with counted figures. Control Panel is a screen dashboard of charts answering to filters. Agent Select swaps profiles from a roster, while here everything is on one sheet. Invented ability scores are banned, and so is the sheet layout of any published game.
