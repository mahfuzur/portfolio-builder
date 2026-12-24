---
id: 197
slug: ascii-art
name: ASCII Art
family: spatial
origin: new
layout: onescreen
navigation: hover
motion: stepped
storytelling: glyphs
complexity: 2
compute: light
---

# ASCII Art

## Direction

The whole screen is a grid of typed characters, pale on deep blue, and together they make a picture: hills built from slashes, a lake of tildes, a sky dotted with asterisks, a small house, one tree, a road with marker posts running off to the right. There is no drawing here that a keyboard could not produce. Across the sky the person's name stands in tall block letters assembled from smaller characters, and one sentence about them is typed in a plain line below it. Move the pointer over the house, the road or the tree and the picture near it starts retyping itself, a few dozen characters every tick, until a bordered window of readable text has replaced that piece of landscape. Move away and the scenery types itself back.

## Visual identity

- **Palette:** ground `#0f1a2b`, characters `#c8d3e0`, dim characters `#56657a`, yellow highlight `#ffd866`, coral highlight `#ff8f70`, window ground `#162338`.
- **Typefaces:** Cousine for every cell of the grid and for text in windows, with system faces behind it for scripts it lacks. No second family.
- **Texture and imagery:** only characters. Shading comes from density, a full stop for the lightest tone up to a hash for the darkest, and from the dim colour for distance. Windows are bordered with box-drawing lines. Never a face or figure built out of type.

## Layout and navigation

One fixed screen holding a grid of 120 by 40 cells on wide displays. Six features in the picture stand for the sections, and hovering one opens its window in place; the window stays while the pointer is inside it. A key line along the bottom row names each feature with a letter. On a 390px phone the grid is 44 by 56 cells with the scene recomposed upright, house above and lake below, a tap stands in for hover, and the key line becomes two rows of buttons.

## Signature interaction

Retyping. Text is formed from the very cells that made the picture, spreading outward from the pointer, so a hillside of slashes turns into sentences while the visitor watches. On the road each numbered post opens one job only, and the posts already read change from dim to yellow.

## Motion

Twelve ticks a second, whole characters at a time, with no fades and no movement smaller than a cell. At rest the lake shifts one cell every fourth tick, one star swaps between an asterisk and a plus, and chimney smoke climbs a row. The authored moment is the banner: the name is typed in column by column when the page opens.

## Storytelling

Six features of one landscape hold six sections.

| Resume part | Appears as |
| :--- | :--- |
| About | The house; its window gives a paragraph and a line about life at home |
| Experience | The road, with a numbered post for each job, the nearest being the newest |
| Projects | Boats on the lake, one per project, each opening a short account |
| Skills | The tree, whose leaves are single words grouped by branch |
| Education | A tower on the far hill, listing places and years |
| Contact | A letterbox at the roadside, with the links spelled out in full |

## Any person's content

The road shows eight posts; with many jobs a signpost at the end opens a window listing the rest. The lake takes six boats. A missing section's feature is not drawn and hills fill the space. A long name drops from five-row block letters to three-row, then to two banner lines. Long paragraphs grow a window to 70 by 24 cells and scroll after that. No photo is involved. The art is plain ASCII, but windows are ordinary flowed text and not bound to cells, so right-to-left and non-Latin scripts set correctly; for such names the banner is made by sampling the name, drawn in a system font, into dense and light characters. The scene mirrors for right-to-left.

## Accessibility and fallback

The grid is hidden from screen readers and each window is real text under a heading. Features are buttons, reachable by Tab or by the letters in the key line, so the keyboard does everything hover does. With reduced motion a window opens complete in one tick and the scene is still. At 390px key buttons are 44px. Without scripts the picture is a preformatted header above the text.

## Not this

Not Console, a prompt that answers typed commands: nothing is typed here and there is a picture. Not Teletext, broadcast pages of coloured block graphics called up by number. Not Micro Poster, an image formed from the resume itself in tiny type. Portraits are out, and so is any image converted to characters.
