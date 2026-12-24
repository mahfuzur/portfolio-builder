---
id: 196
slug: gravity-room
name: Gravity Room
family: spatial
origin: new
layout: onescreen
navigation: dragobj
motion: physics
storytelling: things
complexity: 3
compute: medium
---

# Gravity Room

## Direction

An empty white room drawn with four black lines: floor, two walls, ceiling. Bolted high on the back wall is the person's name in heavy condensed capitals, with one sentence fixed under it, and those two lines of type are the only things in here that will not move. A moment after the page opens, six thick blocks drop from above, each lettered with a section name, and thud into a heap on the floor. Everything in this room has weight. Pick a block up and it hangs from the pointer; let go and it falls; fling it and it knocks the others about. Break one open and its contents spill out as smaller, lighter blocks, one per job or project, and whichever block rests on the ledge is printed in full on the wall.

## Visual identity

- **Palette:** wall `#efece6`, room lines and type `#17171a`, heading blocks `#ff5a36`, job slabs `#2d5bff`, project blocks `#12a57a`, skill pebbles `#f4b400`.
- **Typefaces:** Anton for the bolted name and block lettering, Lexend for wall text and small labels.
- **Texture and imagery:** flat solid shapes with square corners and no shadows, except a thin dark line under anything resting on something else. Bolt heads are four small circles. Pebbles are rounded. The room has no furniture but one ledge.

## Layout and navigation

One room, exactly the size of the screen. A ledge is fixed to the right wall at mid height, and the block placed on it has its text printed above in ordinary static type on a 30rem measure. The visitor's way of doing anything is to drag things: lift, carry, drop, throw. Double-clicking a heading block breaks it open, and a "tidy" control stacks every block in columns by section. On a 390px phone the ledge runs across the top under the name, the text takes the upper two fifths, and the heap fills the floor below.

## Signature interaction

Weight that means something. A job slab's size and mass follow the years spent in it, so a ten-year post is a slab that barely moves and a three-month contract is a chip that flies. The visitor feels the proportions of a career in the hand before reading any dates.

## Motion

Rigid bodies under gravity with friction, rotation and very little rebound: things land with a thud and stack. A held block hangs from the pointer on a short spring. When the heap comes to rest, nothing moves at all. The first drop is the authored moment: six blocks fall a fifth of a second apart, and the heaviest shakes the floor line by two pixels.

## Storytelling

Sections are heavy blocks and their items are the things inside.

| Resume part | Appears as |
| :--- | :--- |
| About | The bolted name and sentence, plus one block that prints a paragraph from the ledge |
| Experience | A heading block that breaks into blue slabs, one per job, sized by years |
| Projects | A heading block that breaks into square green blocks, one per project |
| Skills | A block that spills yellow pebbles, one word each, the lightest things here |
| Education | A heading block holding one or two flat tablets with place and years |
| Contact | A block that never breaks; on the ledge it prints the links, which also sit in a fixed corner |

## Any person's content

The room holds eighty bodies on a wide screen and forty on a phone. Each section spills twelve blocks at most; with many items the rest stay in a crate that lists them on the wall. A missing section's heading is never dropped. A block widens for a long label up to three fifths of the room, then the label is cut and given in full on the wall. A long name takes up to three bolted lines, and long paragraphs scroll in the wall text. No photo hangs in the room. The ledge moves to the left wall for right-to-left scripts. Non-Latin lettering uses a heavy system face.

## Accessibility and fallback

Nothing requires throwing. On a keyboard, Tab goes through the blocks in section order, the focused block is lifted to the ledge, and Enter opens a heading. Screen readers get headed sections and never meet the physics. Under reduced motion nothing falls: blocks appear stacked by section and move to the ledge at once. At 390px every block is at least 48px tall. Without scripts the sections print as a stacked list.

## Not this

Not Neo-Brutalist, a loose stack of outlined cards with hard shadows that bounce when thrown; here the look is plain and the weight carries the meaning. Not Instant Photos, prints flicked across a table seen from above. Not Pinball, where a ball does the moving. It must never bury the links, and never let the name fall.
