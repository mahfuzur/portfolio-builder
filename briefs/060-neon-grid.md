---
id: 060
slug: neon-grid
name: Neon Grid
family: movement
origin: draft
layout: depth
navigation: hover
motion: glow
storytelling: modules
complexity: 2
compute: medium
---

# Neon Grid

## Direction

A dark room whose floor is a grid of thin cyan lines running away to a vanishing point. Standing on that floor at different distances are flat rectangular modules, slabs of dark glass with a faint outline, some close and large, others small and far. The nearest carries the person's name in luminous type with one sentence about them; the others show only a title until approached. The pointer is the visitor's presence in the room. As it nears a module the slab's edges brighten from a dull line to a hot glow, the floor lines beneath it light, and its contents come on like a display waking. Move away and it dims. There is one colour of light and it is rationed, so darkness does most of the work.

## Visual identity

- **Palette:** navy black `#060a14` room, slab `#0c1424`, dim line `#14425a` for the resting grid and outlines, cyan `#22e6ff` for light, text `#dff6ff`, muted `#6f8fa6` for labels.
- **Typefaces:** Rajdhani for module titles and the name. Exo 2 for reading text. Share Tech Mono for labels and dates.
- **Texture and imagery:** the grid is drawn in canvas with lines thinning toward the horizon. Glow is built from layered shadows on outlines and titles; reading text never glows. No sun, mountains, palm trees or chrome.

## Layout and navigation

A scene in CSS perspective with modules in three ranks: About near and central; Experience and Projects in the middle rank; Skills, Education and Contact far back. Moving the pointer tilts the view a few degrees. Hovering is how the visitor reads: a hovered module steps forward one rank and switches on, and a click pins it so text can be selected. On a 390px phone the ranks become a single file receding up the screen; whichever module is under the centre while scrolling counts as approached, and a tap pins it.

## Signature interaction

Light by proximity. Brightness is continuous, not on or off: a module starts to respond from 300px away, and the floor lines between pointer and slab light as a path. Sweeping across the room leaves several modules half lit, and hovering a skill makes the jobs that used it pulse faintly. The visitor learns what is connected before reading a word.

## Motion

Glow rises in 200ms and falls in 600ms, so light trails slightly behind the pointer. The grid drifts toward the viewer at one line every four seconds. The authored moment is power-up: floor lines switch on one by one from the horizon forward, then the outline of the name module traces alight and its type comes on.

## Storytelling

Parts of the resume stand in the room as modules.

| Resume part | Appears as |
| :--- | :--- |
| About | The nearest module: name and sentence, with a paragraph once pinned |
| Experience | A middle-rank module of stacked slabs, one per job, each lighting on its own |
| Projects | A middle-rank module of slabs side by side; a pinned one shows summary and result |
| Skills | A far module of small outlined tags by group, linked by pulses to jobs |
| Education | A far module with each qualification as a two-line entry |
| Contact | The far right module, its links drawn as outlined keys |

## Any person's content

A module shows up to five job slabs. With many more it shows five and an "earlier" slab that, once pinned, fans the rest into a scrolling list. Project slabs stop at six in the same way. An empty section places no module and its rank spaces out again. No photo is needed. A long name widens its module to 80 percent of the screen and then wraps. Long paragraphs scroll inside a pinned module. Right-to-left scripts mirror the ranks, and non-Latin scripts keep the glow on whatever face they fall back to.

## Accessibility and fallback

Modules are focusable in reading order; keyboard focus counts as approach and Enter pins. Screen readers get each module as a headed region with all content present. With reduced motion the grid is static, the view does not tilt and light switches without a trail. Body text is pale on slab at high contrast. At 390px tap targets are 44px. Where 3D or scripts are unavailable, modules stack flat with cyan outlines.

## Not this

Not Synthwave Horizon, where a camera drives toward a magenta sun past chrome lettering. Not Neon Megacity, a street of stacked signs in magenta and yellow with glitches. Not Floating Panels, which flies a camera between translucent sheets. One glow colour only, never a rainbow, and never glowing body text.
