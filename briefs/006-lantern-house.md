---
id: 006
slug: lantern-house
name: Lantern House
family: place
origin: built
layout: scenes
navigation: light
motion: glow
storytelling: rooms
complexity: 3
compute: heavy
---

# Lantern House

## Direction

It is night and the house is unlit. All a visitor carries is a small lamp where their pointer is, a pool of amber about a hand wide in blue-black mist, and whatever it passes comes up out of the dark. First the person's name in an old book face, its letters throwing long shadows through the mist away from the flame, then a sentence beneath. Left alone, the lamp drifts off to wait beside the next thing worth reading. Every chapter is a room, and walking into one lights it properly, so the main text is never something to hunt for. The lamp adds warmth and finds the extras: a remark in the margin, a moth, an object on a shelf that opens as the flame comes near.

## Visual identity

- **Palette:** night `#06080d` as ground, moonlight `#b3c0d6` for body text, high moon `#dfe7f3` for headings, dusk grey `#97a5bc` for secondary text, ember `#e8954a` for the flame and links, lamp glow `#ffe3b8` for lit surfaces.
- **Typefaces:** IM Fell Double Pica for the name and room titles, Alegreya Sans for reading text.
- **Texture and imagery:** a slow fog rendered in a shader, in which headings cast real shadows along the line to the lamp. Rooms and furniture are thin moon-coloured line drawings that fill with warm tone when lit. A few stars.

## Layout and navigation

Rooms follow one another down the page as full-height scenes. The pointer is the light: anything within about 500px of it responds. The experience scene shows the whole house in cross-section with the light climbing it floor by floor. On a 390px phone there is no hovering pointer, so the lamp follows a finger while it is down and otherwise rides at the reading line as the page scrolls; the cross-section becomes a tower one room wide.

## Signature interaction

Holding the lamp still. Text beside it brightens and the flame lowers so the words are never glared out, a circling moth settles, and a margin remark fades up that will say something different the next time the light returns. Patience shows more than movement does.

## Motion

Everything is a change of brightness. Rooms warm over most of a second as they are entered, lit lines bloom slightly, and things dim again behind the visitor; nothing slides or bounces. The authored moment comes at the start, when the light crosses the name unaided in about three seconds and the letters' shadows swing round as it passes.

## Storytelling

The resume is a house, and each part is a room.

| Resume part | Appears as |
| :--- | :--- |
| About | The entrance hall: the name by first light, then one statement in a single pool of lamp |
| Experience | The house in cross-section, a furnished room per job, oldest by the front door and newest under the roof |
| Projects | The study, where small objects on shelves open into a title and an account |
| Skills | The attic window: stars joined into labelled groups |
| Education | The ground-floor room nearest the door, with a desk and a book |
| Contact | The porch at first light, where links are lit without the lamp |

## Any person's content

The house is built to fit: two rooms to a floor, up to five floors, and beyond ten jobs the earliest share a cellar as a list. One job makes a one-room cottage. Rooms are furnished from a kit of line-drawn pieces (desk, counter, workbench, long table, easel, sink) picked by a tag on the job, then by keywords in its title, then in rotation. The study shows nine generic objects, a jar, a key, a bell, assigned by hash; with many projects the rest are listed in a drawer below. No photo or portrait is used. A long name breaks onto two lines and the opening sweep slows to cover it. Long paragraphs are fully lit on entry. A missing section is a room that was never built. Right-to-left and non-Latin scripts get a Noto Serif face and a sweep that runs in the reading direction.

## Accessibility and fallback

The server sends the page fully lit, and it goes dark only once the light is confirmed to work, so a browser without scripts or shaders still gets a readable page. With reduced motion every room is lit and the fog is still. Keyboard focus acts as the lamp. Screen readers get plain headed sections. At 390px targets are 44px.

## Not this

Stained Glass also makes the pointer a light, though there it shines through the coloured panes of one window. Hotel Keys has rooms too, opened with a key from a rack. Text that can only be found with a torch is the thing to avoid.
