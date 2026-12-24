---
id: 077
slug: screening-room
name: Screening Room
family: screen
origin: draft
layout: strip
navigation: arrows
motion: snap
storytelling: episodes
complexity: 2
compute: light
---

# Screening Room

## Direction

Lights down. The screen is deep plum, and across it run long horizontal shelves of title cards, each shelf a category of one person's work. Above the first shelf a featured banner carries the name in heavy rounded capitals and a single sentence, the way a catalogue introduces tonight's pick. Cards are small posters drawn in code: a block of colour, a geometric mark and a title, no faces. One card is always in focus, ringed in amber and slightly larger, and the arrow keys move that ring a card at a time or a shelf at a time. Every job is a season, and what happened there is listed as its episodes. The mood is a quiet evening spent choosing what to watch, except that every title is the same person.

## Visual identity

- **Palette:** ground plum `#17121f`, shelf panel `#241b30`, text `#f1ebf7`, focus amber `#ffb547`, tag teal `#4fc4b8`, quiet lilac grey `#9a8fa8`.
- **Typefaces:** Outfit at 700 for titles and the name; Hanken Grotesk for synopses and labels.
- **Texture and imagery:** each poster is generated from its title: two flat colours picked by hash, one large shape (arc, bar, ring or steps) and the title set bottom left. A soft vignette darkens the shelf ends. No logos or brand colours.

## Layout and navigation

The page is a stack of horizontal strips. Each has a label and a row of 16:9 cards that runs off the right edge. Left and right move focus along a strip, up and down change strip, Enter opens the focused card and Escape closes it. An opened card drops a panel directly under its strip with the synopsis and, for a job, its episodes. A pointer may click any card. On a 390px phone each strip swipes sideways with one and a half cards showing, and a tap opens.

## Signature interaction

The episode list. Opening a season shows its work as numbered episodes, each with a one-line synopsis written by the person, and left and right now step through episodes while the banner above changes to match. A visitor reads a career the way they would browse a series: skim the titles, then settle into one.

## Motion

Focus never glides. The amber ring jumps to the next card, the strip shifts by exactly one card width in 90 milliseconds, and the panel snaps open at full height. Pushing past the last card snaps back. The authored moment is the opening: the banner cuts through three poster cards in quick succession and locks onto the name.

## Storytelling

Jobs are seasons and their contents are episodes.

| Resume part | Appears as |
| :--- | :--- |
| About | The featured banner, then a "Start here" strip with the person's own account |
| Experience | A "Seasons" strip: one card per job, opening to its numbered episodes |
| Projects | A "Specials" strip: one card per project, opening to a synopsis and outcome |
| Skills | A "Genres" strip of tag cards; opening one lists every title with that tag |
| Education | A "Pilot" strip: where it began, one card per course or qualification |
| Contact | A final "Credits" strip whose cards are the links to reach the person |

## Any person's content

A strip is built only for sections that exist, so a missing section leaves no empty shelf. One job makes a strip of one wide card, while many jobs, fifteen or more, run further right with a count at the strip's end. Episodes are capped at eight per season, the rest folded under "more from this season". No photo is needed because posters are generated. A long title wraps to three lines on its card and is then cut, with the full text in the panel. In right-to-left scripts strips start at the right and the arrow keys reverse; non-Latin titles use a fallback face at the same weight.

## Accessibility and fallback

With reduced motion the opening sequence is skipped. The whole catalogue works by keyboard alone, with focus shown by the amber ring plus a 3px outline. Strips are lists with headings, cards are buttons, and the opened panel is announced to screen readers. At 390px nothing needs an arrow key, targets are 44px or more, and the page scrolls vertically as usual. With scripts off, each strip prints as a heading with its entries in full.

## Not this

Showreel plays full-screen showcases one after another through wipes; this is a catalogue of many small cards moved through with arrow keys. Living-Room Console has a handful of large tiles and a gamepad. Library Stacks is also a strip that opens, but its book spines slide out and nothing here does. Never borrow a real streaming service's colours, logo or interface.
