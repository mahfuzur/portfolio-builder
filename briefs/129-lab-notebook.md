---
id: 129
slug: lab-notebook
name: Lab Notebook
family: science
origin: new
layout: column
navigation: tabs
motion: inkdraw
storytelling: experiments
complexity: 1
compute: light
---

# Lab Notebook

## Direction

This is the working record, not the published result. A hard-backed notebook lies open at a single page of pale blue squared paper, numbered in the top corner, with a ruled box at the head for the date and a line at the foot for a signature. The first page says who it belongs to: the person's name written in pen, and one sentence about them where the owner's details would go. After that the notebook follows the habits of a real bench book. Each project is written up as an experiment under four fixed headings, sketches are made straight onto the grid, results are boxed in red, and methods are cross-referenced by page number. Coloured paper flags stick out from the edge of the page so the visitor can turn straight to any part.

## Visual identity

- **Palette:** cover cloth and ground `#2b3a34`, page `#f7f4ea`, grid squares `#c9d6e2`, blue-black ink `#1e2a44`, red pen `#c23b2e`, pencil `#7a7a78`.
- **Typefaces:** Kalam for handwritten headings and margin dates. Literata for the running text so long entries stay readable. Courier Prime for page numbers and the pasted-in printed slips.
- **Texture and imagery:** a 5 millimetre grid, a faint margin line, strips of clear tape over pasted slips, and small line sketches chosen from a set of eight (a curve on axes, a flow of boxes, a vessel, a floor plan and so on). No stains and no invented formulas.

## Layout and navigation

One page-wide column, 720px at most, centred on the dark cover. Six flags run down the right edge: Owner, Experiments, Log, Methods, Training, Contacts. Choosing a flag replaces the column with that part of the book, and the column then scrolls through its pages. On a 390px phone the page fills the width with 16px margins and the flags move to a fixed row across the top, each 60px wide with a short label.

## Signature interaction

The page references work. Every method named inside an experiment carries a pencilled "see p. 23", and choosing it turns to the Methods flag with that row ringed in ink. The Methods table points back the other way. The visitor learns which skills did real work, because those rows collect the most references.

## Motion

When a flag opens, the heading's underline and the first sketch are drawn stroke by stroke in about 700 milliseconds while the text is already there to read. The authored moment belongs to the red pen: as a conclusion comes into view, one continuous hand-drawn rectangle closes around it. Rings and underlines are drawn once and stay.

## Storytelling

Projects are experiments, and everything else is a part of the book that supports them.

| Resume part | Appears as |
| :--- | :--- |
| About | the owner's page: name, one sentence, and a short note in the person's own words |
| Experience | the Log: one dated entry per job with the date range in the margin |
| Projects | experiments, each with aim, method, observations and a boxed conclusion |
| Skills | Methods and materials: a hand-ruled table with page references to experiments |
| Education | the Training record, a printed slip taped onto a page |
| Contact | a label pasted inside the back cover with the person's links |

## Any person's content

With no projects the Experiments flag is never cut and the Log leads. When there are many experiments, more than six, the flag opens on a contents list with page numbers. If the person supplies a single paragraph for a project, it sits under Observations and the missing headings are simply not written. Where a photo might go there is a line sketch. On the owner's page a long name wraps across three ruled lines, and long entries break every 250 words with "continued overleaf". Right-to-left scripts move the flags to the left edge and the date margin to the right, and non-Latin text drops the handwriting face for the script's own.

## Accessibility and fallback

The flags are a true tab list: arrow keys move between them from the keyboard and Enter opens one. The four headings inside an experiment are real headings, so screen readers can jump by them. If reduced motion is requested, every stroke is already drawn. At 390px nothing scrolls sideways and flags are 44px tall. With scripts off, all six parts print in one long column and the flags become anchor links.

## Not this

Not Typewriter Journal, a private diary typed key by key with no fixed structure. Not Academic Paper, the finished article with an abstract, figures and footnotes that open on hover, and not Sketchbook, where drawings fill the page and the visitor doodles. It must never become a scrapbook, and never decorate itself with equations the person did not write.
