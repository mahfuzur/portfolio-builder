---
id: 033
slug: postcard-rack
name: Postcard Rack
family: paper
origin: new
layout: objects
navigation: open
motion: spin
storytelling: postcards
complexity: 2
compute: medium
---

# Postcard Rack

## Direction

Outside a shop near the sea stands a wire rack that turns on its post, each pocket holding a picture postcard. A painted sign on top gives the person's name and, in smaller brush lettering, one human sentence. The rack has several faces and the visitor sees one at a time, six cards to a face. The pictures are flat-colour views built from simple shapes: a harbour, a row of houses, a hillside, a classroom window, a workshop bench. Click a card. It lifts out of its pocket, comes forward and turns over. The back is divided the usual way: a short handwritten message on the left, an address on the right, and a postmark whose date is the real date of that piece of work.

## Visual identity

- **Palette:** shop wall `#e9e2d0`, rack wire `#2d3436`, card back `#fbf7ec`, postal red `#d1483b`, sea blue `#2f7fa3`, sun yellow `#f2b632`.
- **Typefaces:** Chango for the big lettering on card fronts; Caveat for the handwritten messages; Josefin Sans in small capitals for the printed lines on the back.
- **Texture and imagery:** fronts are generated SVG scenes in five or six flat colours with a white border and a light halftone in the sky. Stamps are tiny engraved-style emblems (a boat, a kettle, a pencil); postmarks are rings with wavy cancellation lines.

## Layout and navigation

The rack stands in the centre, about 560px wide, as a set of separate cards in pockets, two across and three down per face. Arrows either side turn it to the next face. The main act is opening: click a card, or press Enter on it, and it leaves its pocket and flips in place over the dimmed rack. Click away to drop it back. On a 390px phone a face is one column of three cards, and the opened card fills the width with the message stacked above the address.

## Signature interaction

Reading the back. The front is only a picture and a place name; everything said about that job is on the reverse, in the first person, in sixty words or fewer. The limit matters: a postcard has no room for a list of duties, so each one says what the place was like and what was done there.

## Motion

The rack rotates about its post with weight: it starts slowly, swings a few degrees past the next face and comes back. An opened card spins half a turn about its upright axis in 500ms. The authored moment comes on load, when the rack makes one unhurried quarter turn and settles on its first face.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The sign on top of the rack, and the first card, sent from home, about where and how they live |
| Experience | One card per job: the front shows the kind of place, the postmark gives the dates, the message tells it |
| Projects | Cards with large block lettering spelling the project name |
| Skills | A card that is a sheet of stamps: every stamp is one skill with a small emblem |
| Education | A card from the town of study, postmarked with the year the qualification was awarded |
| Contact | A reply-paid card in the last pocket, already addressed, whose address lines are the links |

## Any person's content

Faces are added as cards require: six cards a face, between three and eight faces. A person with one job and no projects still fills three faces, since spare pockets hold plain "greetings" views; someone with many jobs, fifteen or twenty, gets extra Experience faces in date order. Empty sections add no cards. Messages stop at sixty words. Long place names shrink the front lettering and then wrap to two lines. No photo is ever placed on a front: each view is drawn from one of twelve scene types the person picks. Right-to-left scripts swap the halves of the back; non-Latin messages are set in Noto Sans italic.

## Accessibility and fallback

Cards are buttons in a list, named by place and dates, and an opened card's message is announced to screen readers as it turns. Keyboard: left and right arrows turn the rack, Tab moves through the six cards, Enter opens, Escape returns. Reduced motion: faces change and cards show their backs without spinning. On a 390px phone cards are 300px wide with 17px handwriting. Without scripts the page lists every message under its place name.

## Not this

Not Trading Cards, which are dealt from a pack and carry stat bars; a postcard has a view, a message and a date, never a score. Not Flip Card, a single card alone on an empty screen. It must never use photographs of real places or a real postal service's marks.
