---
id: 072
slug: code-editor
name: Code Editor
family: screen
origin: new
layout: sidebar
navigation: tabs
motion: typeon
storytelling: files
complexity: 2
compute: light
---

# Code Editor

## Direction

An editor window in a dark slate theme. A narrow file tree runs down the left: a folder named after the person, and in it about.md, experience.yaml, projects.json, skills.csv, education.txt and contact.card. One tab is open already, readme.md. Its first line is a heading with the person's name and its second a plain sentence about them. Line numbers run down the gutter, a cursor blinks after the last word, and text is tinted by its job: headings one colour, field names another, values a warm third. Every section of the resume is a file in a different format, so the same life is read as prose, as a list and as a table. A preview button turns any file into ordinary formatted reading, for visitors who would sooner not look at markup.

## Visual identity

- **Palette:** editor slate `#1e2230`, sidebar `#171a25`, text `#d6dbe8`, field blue `#7fb4ff`, value amber `#f2c37b`, comment grey `#7c869c` for line numbers and notes.
- **Typefaces:** Fira Code for file contents. Fira Sans for the tree, tabs, status line and the preview.
- **Texture and imagery:** none. File types are marked by a small coloured square before each name. A status line at the foot gives line and column, the format, and the preview switch.

## Layout and navigation

A 220px sidebar holds the tree; beside it are a strip of tabs, the editing area and the status line. Choosing a file opens it in a new tab, and the tabs are how the visitor moves: click to switch, close with the cross, drag to reorder. With preview on, a wide screen shows source on the left and the rendered result on the right. On a 390px phone the tree becomes a drawer behind a files button, tabs scroll sideways, and preview is the default view with a switch to source.

## Signature interaction

Source and preview of the same file. A teacher's experience.yaml reads "role: Year 4 class teacher" in source and becomes a clean dated list in preview; skills.csv becomes a table; projects.json becomes cards. Nothing is hidden behind the page, because the page is its own data, and each file can be downloaded as it stands.

## Motion

A file types itself in the first time it is opened, top to bottom, the whole of it inside about a second, with colour arriving as each word completes; after that it opens at once. The authored moment is the first file: readme.md is empty except for a blinking cursor, the name is typed at a human pace, there is a pause, then the sentence.

## Storytelling

Each resume part is a file, and each file has its own format.

| Resume part | Appears as |
| :--- | :--- |
| About | readme.md and about.md: a heading and paragraphs of plain prose |
| Experience | experience.yaml: a block per job with role, place, dates and a list of what was done |
| Projects | projects.json: an entry per project with name, year, summary and result |
| Skills | skills.csv: columns for area, skill and since, previewed as a table |
| Education | education.txt: one qualification per line with its year |
| Contact | contact.card: a few lines of label and value; in preview, links as buttons |

## Any person's content

Files are generated from the person's entries, so length is free. With many jobs, more than eight, each block in experience.yaml is folded to its first line and unfolds on a click. An empty section has no file in the tree. No photo is involved. A long name wraps in the readme heading and is cut in the tree. Long paragraphs wrap softly at the editor's width with a hanging indent. For right-to-left scripts the gutter moves to the right and lines align from that side, while field names stay as written; non-Latin scripts use a monospace of their own.

## Accessibility and fallback

Preview is real headings, lists and tables, and it is what screen readers are given first; source is plain text with line numbers hidden from them. The tree and tabs follow the standard keyboard patterns: arrows to move, Enter to open. With reduced motion nothing types and the cursor is steady. At 390px no line of source forces sideways scrolling in preview. Should scripts not load, all files appear in preview form, one after another.

## Not this

Where Console answers typed commands at a prompt, this only opens files. Diff View sets two versions against each other, and Commit Graph draws history as dots on a line. No real editor's icons or theme are copied, files are never padded with meaningless code, and nobody has to read markup to find a phone number.
