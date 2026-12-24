---
id: 079
slug: living-room-console
name: Living-Room Console
family: screen
origin: draft
layout: panels
navigation: gamepad
motion: lightsweep
storytelling: tiles
complexity: 2
compute: light
---

# Living-Room Console

## Direction

Built to be read from a sofa three metres away. The screen has wide safe margins, no type smaller than 24px, and only a few things on it: a profile card in the top left with the person's name and a sentence, a row of five large tiles across the middle, and a hint line along the bottom showing which button does what. Behind them, slow bands of slate and teal drift like a screensaver. One tile is always in focus, and when focus arrives a pale band of light crosses its face once, the way a lamp catches a glass door. A gamepad drives everything; arrow keys do the same job. Pressing the menu button slides a quick menu in from the left with contact links and settings.

## Visual identity

- **Palette:** ground slate `#0e1726`, tile `#1b2a41`, text `#eef3f8`, sweep light `#ffe9b0`, accent sea green `#58c7a6`, quiet blue grey `#8796ab`.
- **Typefaces:** Lexend for everything on screen, chosen for legibility at distance; Sometype Mono for the hint line.
- **Texture and imagery:** tiles are flat panels with a 16px radius and one large line glyph each, drawn in SVG. The backdrop is three blurred gradient bands on a canvas. Button hints use plain circles marked by position (south, east), so no maker's symbols or colours appear.

## Layout and navigation

Three panels share the screen: the profile card, the tile row and the hint line, with the quick menu as a fourth that overlays from the left. The left stick or directional pad moves focus, the south button opens a tile, the east button goes back, and the shoulder buttons jump between panels. An opened tile widens into a panel of sub-tiles, one per job or project. Arrow keys, Enter and Escape mirror the pad. On a 390px phone the tiles stack as five full-width bands, the hint line is removed, and a tap opens.

## Signature interaction

Plugging in a gamepad. The hint line notices the pad and changes its labels from keys to buttons, and a short rumble confirms the first press where the browser allows it. From then on a visitor can read an entire career from across the room, pad in hand, without touching a keyboard.

## Motion

Focus triggers a light sweep: a soft diagonal band, 30 percent of the tile's width, crosses the tile in 500 milliseconds and leaves a faint lit edge on the top border. Nothing else on the tile moves. The authored moment comes at start-up, when a single sweep crosses the whole screen from left to right, lighting the profile card first and each tile in turn.

## Storytelling

One large tile stands for each part of the resume.

| Resume part | Appears as |
| :--- | :--- |
| About | The profile card, and a first tile that opens to the person's own account |
| Experience | A tile that opens into sub-tiles, one per job, each with dates and a story |
| Projects | A tile of sub-tiles showing a generated emblem and a title for each project |
| Skills | A tile that opens to grouped lists, set large in two columns |
| Education | A tile with one sub-tile per course or qualification |
| Contact | The quick menu: links, plus theme and motion settings |

## Any person's content

Tiles appear only for sections supplied and the row re-centres, so a missing section leaves four tiles, or three. Sub-tiles show six at a time and page sideways when there are many; fifteen jobs become three pages with a page marker. No photo is required: the profile card carries initials in a circle. A long name drops from 56px to 36px and wraps to two lines, and stories are held to 60 characters a line and scroll with the stick. Right-to-left scripts mirror the row, the menu side and the stick directions; non-Latin text uses Noto Sans at the same sizes.

## Accessibility and fallback

Reduced motion removes the sweep and the drifting backdrop, leaving a solid focus border. Every action has a keyboard equivalent and a visible 4px focus ring. Tiles are buttons inside a labelled group, opened panels are announced, and screen readers get the hint line as plain text once, not on every move. At 390px touch replaces the pad and targets are full width. If the gamepad interface or scripts are unavailable, the page is a readable list of sections.

## Not this

Where Screening Room fills the screen with long rows of small cards, this has five tiles and a lot of air. Eight-Bit Arcade also takes a gamepad, but it is a pixel game on one screen. There are no charts, counters or filters as in Control Panel. A real console's dashboard, sounds and button symbols are off limits.
