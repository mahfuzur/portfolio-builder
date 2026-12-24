---
id: 200
slug: transit-map
name: Transit Map
family: spatial
origin: draft
layout: canvas
navigation: pins
motion: inkdraw
storytelling: stations
complexity: 3
compute: light
---

# Transit Map

## Direction

Picture the folded diagram handed out at any underground station, redrawn for one life. On cream paper a handful of coloured lines run only level, upright or at forty-five degrees, with a tick for every station and a white ring where two lines cross. Each line is a strand of the person's career, perhaps clinical work, teaching, study and side projects, and each station is a job or a project named in plain lettering beside its tick. The title block in the corner gives the person's name where a network's would be, with one sentence as its subtitle, and a "you are here" marker rings the station that introduces them. Choose any station and its line inks itself from the terminus to that stop, then a card opens with what happened there.

## Visual identity

- **Palette:** paper `#f8f6f0`, ink `#1d2433`, red line `#d8343a`, blue line `#1f6fd1`, green line `#1d9a6c`, yellow line `#f0b323`.
- **Typefaces:** Barlow for station names, the title block and cards, Barlow Condensed for crowded labels and the key.
- **Texture and imagery:** SVG lines 8px thick with rounded corners, square ticks, ringed interchanges and a key in a ruled box. A faint fold cross divides the sheet in four.

## Layout and navigation

The diagram is a sheet wider and taller than the screen that can be dragged about. Stations are spaced evenly whatever the years between them, because this is a diagram and not a calendar. Stations are the pins: choosing one centres the view on it and opens its card alongside, with buttons for the next and previous stop and, at a ring, a change of line. On a 390px phone the view opens on the "you are here" station, cards rise from the bottom, and a "line view" lists one line's stops in a vertical strip.

## Signature interaction

Changing lines. A ring marks a time when two strands of work shared a station, and its card tells both sides. Moving from one strand to another happens there, as it would for a traveller, so the visitor finds out how the parts of a career connect.

## Motion

Lines are inked with a pen. The stroke grows from the terminus at a steady rate, each tick is set down as the pen passes, and the name is written after it. Lines not yet travelled wait in a pale tint. On load comes the authored moment: the first line draws itself to the "you are here" station and the ring closes around it.

## Storytelling

Strands are lines and everything on them is a station.

| Resume part | Appears as |
| :--- | :--- |
| About | The "you are here" station at the main interchange, with a paragraph on its card |
| Experience | Stations along the main lines, one per job, the oldest at the terminus |
| Projects | Stations on a branch or loop that meets its line at the job they came from |
| Skills | Small symbols beside station names, explained in the key; a symbol picked there rings every station using it |
| Education | The first stops on a study line that starts from its own terminus |
| Contact | The last terminus, where all lines end, with a dashed extension drawn beyond |

## Any person's content

The person names two to four strands. If none are given, the lines are Work, Study and Projects. A fifth strand is drawn dashed in ink, since there are four line colours. One job still makes a map of three stops. A line runs twelve stations before turning, and with many it doubles back in a long bend to stay on the sheet. No projects means no branch, and any missing section leaves no line. Labels take 22 characters on two lines, set at an angle where crowded; a long title is given in full on the card. The sheet has no photo. The map mirrors for right-to-left scripts, with labels left of their ticks. Non-Latin labels use a system face.

## Accessibility and fallback

The drawing is hidden from screen readers, which get the same content as nested lists: lines, then stations. On a keyboard the left and right arrows travel along a line and up and down change line at a ring. Under reduced motion every line is fully drawn from the start. Each station has a 44px hit area at 390px, whatever the size of its tick. Without scripts the lists are the page.

## Not this

Commit Graph is a version history down one spine whose dots open what changed. Open City Map is a stylised city seen from above with mission pins, and Museum Floorplan is a plan of numbered rooms. This is a diagram with no geography. It must never imitate a real network's map, line names, roundel or lettering.
