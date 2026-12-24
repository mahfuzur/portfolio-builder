---
id: 004
slug: island-realm
name: Island Realm
family: spatial
origin: built
layout: scene3d
navigation: walk
motion: camera
storytelling: places
complexity: 3
compute: heavy
---

# Island Realm

## Direction

A small island sits in a calm sea, modelled in flat-shaded low-poly shapes like a painted wooden toy. From above you can take in all of it: a cottage, a tree with a desk under it, a harbour, a lighthouse, a workshop, a lookout and a gate, joined by one pale footpath. Beside the island, on a cream card, are the person's name in a rounded serif and a sentence about them. Scroll and a little figure sets off along the path while the camera comes down from the overview to stand near each place in turn. The day moves with the walk. It is early morning at the cottage, noon by the harbour, dusk at the lighthouse, and by the gate every building has its lamp lit against a navy sky.

## Visual identity

- **Palette:** card cream `#fbf4e4` for text panels, ink `#1d2a30` for type, roof red `#b2351f` as the accent and path marker, sea teal `#1c666b`, lamp amber `#ffc873` for lit windows after dark, night navy `#161c3c` for the late sky.
- **Typefaces:** Young Serif for the name and place titles, Hanken Grotesk for panel text and labels.
- **Texture and imagery:** no textures. Every facet is one flat colour under a single sun, and terrain is a coarse mesh with visible triangles. Buildings come from a kit of simple solids. A small SVG map repeats the path and shows where the walker is.

## Layout and navigation

One real-time 3D scene fills the screen and stays fixed. Text arrives on a card covering the left or right 40 percent, and the camera frames each place in the part left free. Moving forward means walking: scroll, arrow keys or the map move the figure along the footpath, and the camera rests once per place. On a 390px phone the scene takes the top half, the card sits underneath, and the camera stands closer.

## Signature interaction

Clicking any landmark, on the island or the map, and watching the figure walk there along the path instead of jumping. The route passes the places in between, so even a shortcut shows the order of the life and how far the latest place lies from the first.

## Motion

The camera does the storytelling. It orbits down from the overview, glides between places on an eased path, and holds still while a card is read. Light and weather follow position along the walk, never a clock. The authored moment is the first scroll, when the whole-island view tips forward and settles beside the cottage.

## Storytelling

Resume parts are places, visited in walking order.

| Resume part | Appears as |
| :--- | :--- |
| About | The cottage at the south end, where the card says why the person does this work |
| Experience | Up to five buildings along the east shore, one per chapter, each with its own card |
| Projects | The lookout tower, whose view takes in a market of small stalls, one per project |
| Skills | The workshop, with tools grouped on its card by kind |
| Education | The first stop on the east shore, a desk under the tree |
| Contact | The gate at the far end, lamps lit, with links on the card |

## Any person's content

The island's shape is fixed; what stands on it is chosen. Each job names a building from a kit of fourteen (school, clinic, shop, office, studio, farm, ship), or gets one by keyword from its title, or takes the next free model. Jobs are spread over five plots. Beyond five, neighbours share a plot and its card pages through them; with one job, four plots stay as meadow. The life-outside-work clearing holds one prop from a hobby kit matched the same way, or a bench. With many projects the market shows eight stalls and the card lists the rest. An empty section removes its building and the path skips it. No photo appears; the walker has no face. Long names shrink to fit the card and long text scrolls inside it. For right-to-left and non-Latin scripts the card swaps sides and uses a Noto face.

## Accessibility and fallback

The page is a normal headed document first: without 3D support, without scripts or with reduced motion, a still illustration of each place sits above its text. Screen readers get the sections in order and ignore the canvas. Every place is reachable from the keyboard through the map's links, and focus moves the walker. At 390px the map collapses to a 44px button.

## Not this

Not Voxel World, where the visitor builds and digs with cubes. Not Isometric Apartment, a single room of clickable objects with no journey. Not Shopfront Street, a flat painted strip walked sideways. A free-roaming game with controls to learn is the wrong direction.
