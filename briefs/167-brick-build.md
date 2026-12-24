---
id: 167
slug: brick-build
name: Brick Build
family: machine
origin: new
layout: scene3d
navigation: assemble
motion: bounce
storytelling: builds
complexity: 3
compute: heavy
---

# Brick Build

## Direction

A square green baseplate on a white table, seen from above and to one side, with six building plots marked out on it and a heap of loose studded bricks waiting beside each. The bricks are glossy red, yellow, blue and white. Only one model is finished when the page loads: a low wall of white bricks along the front edge with the person's name printed across flat tiles, and one sentence about them on the open instruction leaflet lying next to the plate. The rest is for the visitor to put together. Every brick pressed into place adds one line to the leaflet, one job or one project, so a section is read by building it. When a model is done it can be pulled apart and built again.

## Visual identity

- **Palette:** brick red `#d42b1f`, brick yellow `#f5c400`, brick blue `#1e5fbe`, baseplate green `#2f9d56`, table white `#f6f6f1`, print black `#1b1b1b`.
- **Typefaces:** Fredoka for the name tiles and leaflet step numbers, Atkinson Hyperlegible for leaflet text.
- **Texture and imagery:** real-time 3D bricks with round studs, a soft specular highlight and a faint seam between stacked parts. The leaflet is a flat page with line drawings of each step in grey and the new brick in colour.

## Layout and navigation

One 3D scene: the baseplate in the centre, the leaflet as a panel at the right, and a fixed three-quarter camera that can be turned a quarter either way. Choosing a plot moves its loose bricks forward. The visitor assembles: drag a brick toward the model, or just tap it, and it seats on the next free studs. A "build it for me" button finishes the model at two bricks a second. On a 390px phone the plate fills the top half, the leaflet the bottom, and tapping the next brick replaces dragging.

## Signature interaction

The click. A brick released within a stud of its place is pulled down, squashes a little, springs back, and the leaflet prints its line at the same instant. On the experience plot each job is one storey of a tower, so the visitor adds a floor, reads a job, and adds another.

## Motion

Bricks bounce when seated, the model beneath gives a small answering jolt, and loose bricks hop when their plot is chosen. Taking a model apart sends its bricks popping off one by one back to the heap. The authored moment is the last brick of any model: the whole build jumps a few millimetres off the plate and lands square.

## Storytelling

Each resume part is a model, and each item in it is a brick or a layer.

| Resume part | Appears as |
| :--- | :--- |
| About | a small house with an open door, four bricks, each one line of a personal note |
| Experience | a tower with one storey per job, the newest on top and years on its side |
| Projects | a bridge of separate spans, one span per project, with its story in the leaflet |
| Skills | a striped wall where every colour band is a skill group and each brick a skill |
| Education | an arch on two pillars, one course for every brick in the pillars |
| Contact | a letterbox by the plate's edge whose flap opens the person's links |

## Any person's content

The tower shows twelve storeys; with many more jobs the oldest merge into a double-height base brick marked "earlier" that lists them. A single job is a one-storey hut. The bridge has ten spans and then adds a second deck. If a section is empty or missing, its plot is left as bare green plate with no heap beside it. No photo is involved, and the scene has no figures. A long name spreads over two rows of tiles and shrinks to fit, and long leaflet lines wrap freely. For right-to-left scripts the leaflet sits on the left and plots are numbered from the right, with non-Latin text in Noto Sans.

## Accessibility and fallback

With reduced motion bricks appear in place without bouncing and take-apart is instant. The leaflet is a real ordered list with a "next brick" button per section, so keyboard users build with Enter and never need to drag. Screen readers follow the leaflet alone and hear every line whether or not it has been built. At 390px buttons are 48px. If 3D cannot run, each model is shown as a flat step drawing above its list.

## Not this

Not Voxel World, a landscape of cubes to dig through freely; here each model has one right way to go together. Not Isometric Apartment, a furnished room whose objects simply open, and not Jigsaw, flat pieces that reveal a picture. It must never copy a real toy's figures, logo or sets.
