---
id: 090
slug: open-city-map
name: Open City Map
family: game
origin: draft
layout: geomap
navigation: pins
motion: camera
storytelling: districts
complexity: 3
compute: medium
---

# Open City Map

## Direction

Seen from high above, a small invented city lies across the screen like a visitor's map: cream land, pale streets, a blue river with two bridges, green squares of park. It is generated from the person's name, so no two people get the same streets. A title plate in the top left gives the name and one sentence; a minimap in the bottom right shows the whole city with a frame marking the present view. The city is divided into named districts, each standing for a chapter of the life, and red pins stand in them wherever something happened. Choose a pin and the camera lifts, crosses the rooftops and comes down over that spot, where a briefing card lays out what the task was and how it ended.

## Visual identity

- **Palette:** land `#efe6d2`, streets `#fffaf0`, water `#9cc9d8`, parks `#b7d1a3`, pin red `#e4572e`, ink `#2b2a33`.
- **Typefaces:** Encode Sans Condensed in capitals for district names, street labels and the title plate; Encode Sans for briefing cards.
- **Texture and imagery:** flat vector blocks with a thin shadow on one side to suggest height, a compass mark, a scale bar. Districts differ by block shape: tight lanes, long sheds, a grid of towers. No vehicles, weapons or any game's map symbols.

## Layout and navigation

The map fills the viewport as a geographic plane. Pins are the controls: click one, pick it from the numbered list in the side drawer, or press N for the next in story order. The minimap is clickable and its frame can be dragged. Free panning is possible but never needed. On a 390px phone the map is full screen, the minimap shrinks to 96px, briefings rise as a bottom sheet, and a "next pin" button sits by the thumb.

## Signature interaction

The briefing. Each pin opens a card in four short parts: place, objective, what happened, outcome. It is written by the person in plain words, so a nurse's night shift and an engineer's launch read in the same frame. Visited pins turn from red to ink, and the minimap shows at a glance which districts are still unread.

## Motion

The camera does the moving. Travelling to a pin takes about 1.2 seconds: the view pulls up until several districts are visible, slides across, turns a few degrees and descends, easing at both ends. Pins drop a few pixels as the view lands. The authored moment is the opening descent from the whole city down to the home district.

## Storytelling

Districts divide the life; pins mark what happened in them.

| Resume part | Appears as |
| :--- | :--- |
| About | The home district by the park: one pin, the person's own account |
| Experience | The business quarter: one pin per job, numbered in date order |
| Projects | The yards by the river: one pin per project, briefed with objective and outcome |
| Skills | The market square: one stall pin per skill area, listing what it holds |
| Education | The old town: pins at a school, a college or wherever learning happened |
| Contact | The station at the edge of the map: a pin whose card is the links |

## Any person's content

Districts are drawn only for sections that exist, and the generator shrinks the city to fit, so a missing section is not an empty quarter. A district holds twelve pins; when there are many, older ones gather under a numbered cluster pin that opens a list. One job still gets a quarter, just a small one. The city is the portrait, and no photo is asked for. On the title plate a long name wraps, and long briefings scroll inside the card while the four headings stay. For right-to-left scripts the plate, drawer and minimap swap sides; labels in non-Latin scripts are set in Noto Sans without capitals.

## Accessibility and fallback

With reduced motion the view cuts to each pin. Pins are buttons in story order, so Tab and Enter read the whole life by keyboard without panning, and focus moves into the card. Screen readers receive the drawer's list of districts and pins, not the map shapes. At 390px pins have 44px hit areas and the sheet never covers the selected pin. Scripts off, the briefings print in order under district headings.

## Not this

Museum Floorplan is the close one: an indoor plan of numbered galleries with exhibit labels, where this is an outdoor generated city with a minimap and briefings. Transit Map is a diagram of lines and stations with no geography, and Old Atlas is antique and inked by hand. The crime, cars and interface of any real open-world game stay out.
