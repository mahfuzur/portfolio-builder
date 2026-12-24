---
id: 106
slug: lighthouse-floors
name: Lighthouse Floors
family: place
origin: new
layout: scenes
navigation: arrows
motion: snap
storytelling: floors
complexity: 2
compute: light
---

# Lighthouse Floors

## Direction

A lighthouse shown in cross-section, as though one wall had been lifted away. The opening screen is the foot of the tower on its rock at low tide: a painted door, a brass plate beside it lettered with the person's name, and one sentence chalked on the slate a keeper uses for the day's notes. Inside, the tower is a stack of round rooms joined by a spiral stair, and each room is its own full screen. Press the up arrow and the view climbs one flight and stops dead level with the next floor: store room, living room, workroom, chart room, watch room and, at the top, the lamp. Rooms are painted in flat gouache colour with thick walls and one deep-set window, through which the sea sits a little lower every time.

## Visual identity

- **Palette:** whitewash `#f3efe4` for walls, sea slate `#2f4a5a` for water and text, signal red `#c43d2b` for the door, stair rail and focus, brass `#c79a3b` for the plate and lamp, rope tan `#d9c39a` for floorboards, night `#16222b` for the sky at the top.
- **Typefaces:** Bitter for the brass plate and room names, Atkinson Hyperlegible for reading text, Caveat for the chalk slate and the keeper's notes.
- **Texture and imagery:** gouache flats with dry-brush edges. A slightly bowed floor line suggests the curved wall.

## Layout and navigation

Each floor is one full-screen scene and there is no free scrolling between them. The up and down arrow keys, two on-screen arrows, or a column of brass floor plaques at the left edge move the view. On a wide screen the room takes two thirds and a notice pinned to its wall takes one third. On a 390px phone the room sits above the card, the plaques become a bottom bar of 44px buttons, and a swipe up or down also changes floor.

## Signature interaction

Lighting the lamp. On the top floor a brass lever starts the light turning, and its beam comes to rest on small boats out at sea, each one a way to reach the person. Once lit it stays lit: go back down and every window on every floor shows the beam passing.

## Motion

A climb is one vertical slide of exactly a screen height that snaps level in about a third of a second. The stair rail passes and the sea in the window drops by one fixed step. The authored moment is arriving in the lamp room, where walls give way to glass and the sky is suddenly all round.

## Storytelling

The lower the floor, the earlier the time.

| Resume part | Appears as |
| :--- | :--- |
| About | the door and slate at the foot, then the living room, where a paragraph hangs as a framed notice |
| Experience | the workroom: one labelled tool chest per job, newest nearest the stair |
| Projects | the chart room: each project a rolled chart in a rack that opens out on the table |
| Skills | the watch room: skills engraved by group on the brass instruments |
| Education | the store room at the bottom: crates stencilled with the place of study and years |
| Contact | the lamp room: boats on the water, one for each link |

## Any person's content

Floors exist only for what the person supplies. A missing section removes its room and the stair shortens; the least a tower can be is the foot and the lamp. One job is a single chest in the middle of the workroom. With many jobs, fifteen say, the workroom repeats as a second and third floor of five chests, each floor labelled by its years. There is no photo anywhere; frames hold words. A long name wraps onto a taller plate, and a long job title shrinks to fit its chest and is given whole on the card. For right-to-left scripts the stair winds the other way and the card and plaques swap sides.

## Accessibility and fallback

Every floor is a section with a heading such as "Floor 3 of 6, workroom", announced to screen readers on arrival. From the keyboard the arrows, Page Up, Page Down, Home and End move between floors, and Tab walks the items in a room. With reduced motion floors swap without sliding and the lamp is lit but still. At 390px nothing scrolls sideways. With scripts off the floors stack into an ordinary page, foot first.

## Not this

Hotel Keys has rooms as well, but they are entered in any order by taking a key from a rack; here there is one stair and one way up. Lantern House is a dark home searched with a lamp in the hand, and Night Train moves sideways past landscapes. It must never become an office block with a lift.
