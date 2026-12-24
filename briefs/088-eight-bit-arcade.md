---
id: 088
slug: eight-bit-arcade
name: Eight-Bit Arcade
family: game
origin: draft
layout: onescreen
navigation: gamepad
motion: stepped
storytelling: levels
complexity: 3
compute: light
---

# Eight-Bit Arcade

## Direction

Coins not required. The page is the screen of an arcade cabinet from the early eighties: a small playfield of chunky pixels, scaled up by whole numbers and framed by a dark bezel with a strip of marquee art above. In attract mode the person's name stands in tall block letters over one sentence about them, and PRESS START blinks below. Left alone, the screen cycles to a table of achievements listed by year and then to a preview of each level. Start the game and a small lamp-shaped sprite walks through single-screen levels with nothing to dodge and no way to lose. Each level has a few tokens to collect, and every token prints one line about the person in the text bar at the bottom.

## Visual identity

- **Palette:** black `#0b0b12`, white `#f4f4e8`, red `#e4453a`, cyan `#3ac7e0`, yellow `#f7d038`, green `#4cc45a`. Every sprite uses at most three of them.
- **Typefaces:** Press Start 2P for titles and the achievements table; Pixelify Sans for the text bar, where longer lines must stay readable.
- **Texture and imagery:** a 256 by 224 pixel canvas, 8-pixel tiles, sprites drawn from arrays in code. Level backdrops are simple tile patterns: a desk, a corridor, a workshop. Every figure and tile is original; no known game's characters, mazes or sounds.

## Layout and navigation

One screen, no scrolling: the cabinet fits the viewport and the playfield sits inside it. A gamepad's directional pad moves the sprite and its south button confirms; arrow keys and Enter do the same. Start opens a stage-select screen listing every level by name, so any section can be entered directly. On a 390px phone the playfield fills the width and a drawn control panel beneath it has a four-way pad and one round button at 56px. Tapping a token walks the sprite to it.

## Signature interaction

Collecting a fact. Walk the sprite over a token and it pops into the text bar as one sentence; collect the level's set and the sentences join into that section's full story, which then stays readable from the pause screen. Playing is reading, at the pace of a slow walk.

## Motion

Stepped throughout. The game runs at twelve frames a second, the sprite has a two-frame walk and moves in 4-pixel steps, text appears a tile at a time and levels change with a four-step block wipe. The authored moment is attract mode: the name drops into place row by row while its colours cycle through the palette.

## Storytelling

A level is cleared by collecting its lines.

| Resume part | Appears as |
| :--- | :--- |
| About | Level 1, "Home": three tokens that spell out who the person is |
| Experience | One level per job, named for the role, with a token per thing done there |
| Projects | Bonus levels reached from stage select, one per project |
| Skills | An inventory screen listing every skill by area, each lighting once its level is cleared |
| Education | A level called "School", placed before the first job |
| Contact | The CONTINUE? screen after the last level: "yes" shows the links |

## Any person's content

Levels are generated from the sections supplied, so a missing section has no level and stage select is shorter. Job levels are capped at eight; with many jobs, fifteen say, the oldest share one "Early years" level with a token each. A level holds five tokens and extra lines go to the pause screen. The table lists real achievements by year, never invented points, and is omitted when none are given. At this resolution a photo would be mush, so none is asked for. A long name breaks onto two rows of block letters at half size. Scripts the pixel fonts lack, right-to-left and non-Latin ones included, render in a system face inside the same text bar.

## Accessibility and fallback

With reduced motion nothing blinks or cycles and levels cut. Nothing depends on reflexes: there is no timer and no fail state. The pause screen, reachable by keyboard with Escape, offers a "read" mode that shows every section as normal text at 18px. Screen readers are given that text plus a live region for each collected line. At 390px the on-screen pad is used. Without scripts or canvas the read mode is the page.

## Not this

Side-Scroller has a world that scrolls sideways through layered scenery; these levels are single fixed screens. Teletext is blocky and stepped too, but it is a text service keyed by number. Pinball has physics and a ball to keep alive. Copying a known arcade game's characters or mazes is out, and so is hiding the resume behind difficulty.
