---
id: 144
slug: museum-floorplan
name: Museum Floorplan
family: place
origin: new
layout: canvas
navigation: pins
motion: camera
storytelling: exhibits
complexity: 2
compute: light
---

# Museum Floorplan

## Direction

The leaflet handed out at a museum door is a plan: walls as thick black lines, rooms tinted by wing, a dot that says "you are here", and numbered circles where the audio guide has something to say. That leaflet, unfolded flat, is this design. Its title is the person's name, and the introduction printed beside the entrance is one sentence about them. Every job is a gallery, every project a room in the temporary exhibitions wing, and inside each room small rectangles along the walls stand for the things on show. The visitor picks a number. The view travels through the doorways to that room, squares itself up, and the wall label for that stop is read out line by line at speaking pace, with controls to pause or move on.

## Visual identity

- **Palette:** leaflet paper `#f7f5ef`, wall ink `#22252b`, permanent galleries tint `#f1d7b4`, exhibitions wing tint `#cfe0dc`, guide stop red `#d23c2a`, "you are here" blue `#2a62c9`.
- **Typefaces:** Forum for the plan title, room names and stop numbers. Spectral for wall labels.
- **Texture and imagery:** a flat architectural plan with door gaps, a stair symbol and benches in simple outline. Exhibits are empty frames and plinths seen from above, so no pictures are required of anyone.

## Layout and navigation

The plan is one plane larger than the screen once the view has moved in. Numbered pins are the way round: click one, type its number on the handset keypad drawn in the corner, or press next. The label for the current stop sits in a panel at the right with a transport bar. Dragging the plan is allowed but never needed. On a 390px phone the plan takes the top half, the label the bottom, pins grow to 44px once the view is in a room, and the keypad opens from a button.

## Signature interaction

Key in a stop number and the view takes you there. Because it follows the route through real doorways, the visitor learns how the rooms connect: which job led into which, and which exhibition opened off which gallery. With sound switched on, the browser's own voice reads the label aloud.

## Motion

All movement belongs to the view. It glides for about 900 milliseconds along the path through the doors, slows as it enters, and turns a few degrees so the room sits square. The authored moment is the first move, from the whole leaflet down into the entrance hall. Label lines appear one at a time at reading pace; the plan itself never animates.

## Storytelling

Rooms hold the parts of a life, and numbered stops inside them hold the individual things worth pausing at.

| Resume part | Appears as |
| :--- | :--- |
| About | the entrance hall and stop one, whose label is the person's own introduction |
| Experience | the permanent galleries, one room per job, with a stop for each achievement |
| Projects | rooms in the exhibitions wing, each opening off the gallery of its job |
| Skills | the study collection, a long room of cases with one case per skill group |
| Education | the founders' room at the oldest end of the building |
| Contact | the information desk beside the entrance, marked with its own symbol |

## Any person's content

A gallery has one to six stops; when a job has many more achievements, the last stop reads "further works in this room" and lists them. Stops are numbered straight through the building. One job is a single large hall. Fifteen put the permanent galleries on two levels of eight rooms with a level switch. With no projects the exhibitions wing is not built and the plan is narrower; a missing education section omits the founders' room. No photo is needed, since exhibits are outlines. A long name wraps in the title, and room names over 24 characters shorten on the plan and appear whole on the label. Right-to-left scripts mirror the building and put the label panel on the left.

## Accessibility and fallback

Stops are an ordered list of buttons: number keys jump to one and the keyboard arrows go to the next or previous. The label panel is a polite live region, and screen readers always receive the whole label at once, never the timed lines. With reduced motion the view cuts to each room and labels appear complete. Speech is off until asked for. Transport buttons are 44px at 390px. Without scripts the stops print as a numbered list under the plan.

## Not this

Open City Map has pins too, but they start mission briefings in a city of districts. In Dungeon Map a marker walks corridors and chambers are inked on arrival, and Lighthouse Floors climbs a stair between full-screen rooms. This must never become a monument to the person: labels stay under eighty words and modest in tone.
