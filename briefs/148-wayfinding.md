---
id: 148
slug: wayfinding
name: Wayfinding
family: place
origin: new
layout: sidebar
navigation: hover
motion: snap
storytelling: gates
complexity: 1
compute: light
---

# Wayfinding

## Direction

Signs in a big terminal are built to be understood at a walk by people who may not share a language: black on yellow, one heavy typeface, an arrow, a pictogram, a letter and a number. This design is made of nothing else. Down the left side stands a tall yellow direction sign listing where a visitor can go, one line each, with an arrow that shows whether it lies ahead or behind. The rest of the screen is the place they are standing now. It opens at gate A, where the person's name is set in sign lettering as large as the width allows, and one sentence about them takes the lighter second line that signs keep for a translation. Run the pointer down the sign and each gate in turn snaps into view.

## Visual identity

- **Palette:** signal yellow `#ffd21f`, sign black `#111111`, panel white `#ffffff`, experience zone blue `#0b5fd6`, projects zone green `#0f8a4b`, skills zone orange-red `#e2491d`.
- **Typefaces:** Overpass at 800 for sign lines and 400 for second lines and text. Overpass Mono for gate codes and reading times.
- **Texture and imagery:** flat colour only. Arrows in eight directions and a small set of original pictograms built from circles and bars: a figure at a desk, a folder, a hand tool, a book. No aircraft or airline styling.

## Layout and navigation

The sign is a fixed sidebar 300px wide; the main area holds the gates as full-height panels in one stack. Hovering a line on the sign is the way round: the main area jumps to that gate as a preview, and returns when the pointer leaves unless the line is clicked, which pins it. Hovering a zone with several gates opens a second column of lines, each with its reading time in minutes. On a 390px phone the sign becomes a 56px bar across the top that drops open on a tap; a tap pins, and a sideways swipe moves to the next gate.

## Signature interaction

Sweeping the sign. In two seconds a visitor can pass the pointer over every line and see each gate flash up, then click the one they want. The arrows are redrawn from wherever the visitor is pinned, pointing ahead for later gates and back for earlier ones.

## Motion

Everything moves in steps. Panels change in 90 milliseconds with no easing, arrows turn in 45 degree jumps, and zone colours switch at once. The authored moment is on load: all arrows point straight up, then click round one after another to their true headings, like a sign being set.

## Storytelling

Every section is a lettered zone, and every item in it is a numbered gate with a bold line and a lighter one.

| Resume part | Appears as |
| :--- | :--- |
| About | gate A, black on yellow: the name, one sentence, then the person's paragraph |
| Experience | zone B in blue, a gate for each job: B1 is the current role, employer on the second line |
| Projects | zone C in green, one gate per project, with a sign pointing back to its job's gate |
| Skills | zone D in orange-red, a single gate where each skill group has its own pictogram |
| Education | zone E in black on white, a gate per qualification with place and years |
| Contact | the information point, white on black, the last line on the sign |

## Any person's content

One job is gate B with no number. Fifteen are B1 to B15, shown on the sign as two lines of ranges because a zone lists nine at most. Letters stay fixed to sections, so a missing section simply skips its letter and its line is absent. With many projects the second column scrolls inside itself. No photo is used, only pictograms. A long name scales from 96px down to 40px and then wraps; a long job title is cut to one line on the sign and set whole at its gate. Right-to-left scripts move the sign to the right and mirror every arrow, and the second line can hold each heading in another language.

## Accessibility and fallback

The sign is a navigation list of links, and every gate is in the page in order. Keyboard focus previews as hover does and Enter pins. Arrows carry the words "ahead" or "back" for screen readers. With reduced motion panels replace each other with no slide and arrows do not step round. At 390px lines are 48px tall. Without scripts the links are plain anchors.

## Not this

Not Departures Board, a wall of flap rows that is filtered. Not Transit Map, a metro diagram of coloured lines, and not Academic Paper, whose sidebar is a quiet contents rail. It must never copy a real airport or carrier, and it has no boarding passes.
