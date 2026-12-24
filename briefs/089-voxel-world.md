---
id: 089
slug: voxel-world
name: Voxel World
family: game
origin: draft
layout: scene3d
navigation: assemble
motion: stepped
storytelling: biomes
complexity: 3
compute: medium
---

# Voxel World

## Direction

Imagine a box of painted wooden cubes tipped out and built into a small country. The scene is a real three-dimensional model viewed from a fixed corner angle with no perspective, floating on a pale sky. Six regions sit side by side on one slab: a meadow, a terraced hill, a grove of workshops, a ridge streaked with coloured ore, a ring of old stones and a harbour with a lamp. A wooden signboard in the meadow carries the person's name and a sentence about them. In every region a landmark stands half finished, its missing cubes shown as faint outlines. The visitor holds a few cubes in a tray at the bottom and sets them into the outlines, and with each one placed, another line of that section appears.

## Visual identity

- **Palette:** sky `#cfe8ef`, grass `#8cc084`, earth `#b08968`, stone `#8d99a6`, water `#4f9bd9`, signal red `#f25f4c` for the cube in hand and the lamp.
- **Typefaces:** Silkscreen for signboards and region names; Lexend for the reading panel.
- **Texture and imagery:** untextured cubes in matte flat colour with soft contact shadows and slightly rounded edges, like toy blocks. No pixel textures and no figures: the look owes nothing to any existing block game.

## Layout and navigation

A single WebGL scene fills the upper two thirds; a reading panel and the cube tray sit below. Region buttons along the top move the view from one region to the next. The main action is assembly: click an outlined slot to set a cube there, click a placed cube to lift it out again. Every region also has a signpost that opens its full text at once, for anyone who would rather read than build. On a 390px phone the scene takes the top half, slots are enlarged for touch, and a drag turns the model in quarter turns.

## Signature interaction

Digging. Surface cubes in each region can be lifted away, and under a few of them lie small glinting blocks holding extras: a hobby, a favourite failure, a thank-you to a teacher. They are never essential content, and a note by the tray says how many remain.

## Motion

Nothing glides. Cubes appear and vanish whole, the view moves between regions in ten discrete jumps a second, one cube-width at a time, and daylight changes in four steps as regions are completed. The authored moment is the opening, when the slab builds itself layer by layer from the bottom and the signboard is the last piece set.

## Storytelling

Regions are biomes, each with a landmark to finish.

| Resume part | Appears as |
| :--- | :--- |
| About | The meadow: a signboard and a small house whose cubes reveal the person's account |
| Experience | The terraced hill: one terrace per job, oldest at the bottom, each with a marker stone |
| Projects | The workshop grove: one small hut per project, finished by placing its roof |
| Skills | The ore ridge: one coloured vein per skill area, with skills listed on its sign |
| Education | The stone ring: one standing stone per course or qualification |
| Contact | The harbour: lighting the lamp on the jetty shows the contact links |

## Any person's content

Regions are generated only for sections with content, and a missing one leaves a shorter slab, not a bare plot. The hill holds eight terraces; with many jobs, fifteen or more, older ones merge into a broad base terrace that lists them. The grove holds nine huts and then a "more projects" signpost. Each landmark needs at most six cubes however long the text is. No photo is used and no figure stands in for the person. A long name wraps on the signboard, which widens. Text is always in the panel, never on cube faces, so right-to-left and non-Latin scripts read normally there.

## Accessibility and fallback

Reduced motion shows each region complete, with the view cutting between them. Every slot, signpost and region button is in the keyboard order with a visible outline, and Enter places a cube. Screen readers ignore the scene and receive the reading panel, with each new line announced. At 390px slots are 44px. If WebGL or scripts are missing, the panel shows all sections as a plain page with a flat drawing of the slab.

## Not this

Island Realm is a low-poly island that a figure walks across as the page scrolls; here nobody walks and the visitor builds. In Brick Build studded bricks assemble themselves into separate models. Isometric Apartment is an interior to look at, not a landscape to alter. No resemblance to a real block-building game, and no reading that depends on building.
