---
id: 173
slug: paper-diorama
name: Paper Diorama
family: craft
origin: new
layout: depth
navigation: pan
motion: parallax
storytelling: tableaux
complexity: 2
compute: medium
---

# Paper Diorama

## Direction

Cut a landscape out of six sheets of white paper, stand them one behind another in a deep wooden frame, put a warm lamp at the back, and you have a shadow box: the nearest sheet a dark silhouette, the farthest glowing almost orange, and real space between them. The site is a row of these boxes on a shelf, one filling the screen at a time. The front mat of the first box is cut with the person's name, and a paper banner strung across its middle layer carries a sentence about them. Drag the view and your eye moves: near layers slide a long way, far ones hardly at all. Keep dragging and the next box arrives. Each is a small scene from the person's story.

## Visual identity

- **Palette:** paper white `#f6f0e4`, back-light amber `#ffc56d`, mid-layer tan `#d8b98b`, deep shadow `#2c1f17`, frame walnut `#3c2b21`, night blue `#22304b`.
- **Typefaces:** Petrona for banners, mat lettering and stories, Jost for small tags and controls.
- **Texture and imagery:** every layer is an SVG silhouette with slightly irregular scissor-cut edges and a soft shadow cast on the layer behind. Paper has a light fibre grain. Nearer layers are darker because less light reaches them.

## Layout and navigation

The page is a stack of layers in depth. On a wide screen one box fills the viewport inside its frame; panning is done by dragging, which shifts the viewpoint up to fifteen degrees and, past the edge, slides the shelf along to the neighbouring box. Text lives on banners and tags within the layers and on the mat below. On a 390px phone each box is portrait, a sideways swipe pans and then changes box.

## Signature interaction

Looking round a corner. In the experience box each job is a layer, the newest nearest, and older layers are partly hidden behind it. Pan to the side and the earlier ones lean into view with their banners. Choose a layer and those ahead of it part like stage flats to let it be read.

## Motion

Layers shift in proportion to their depth, the front moving about six times as far as the back. Movement follows the hand exactly and coasts briefly on release. The authored moment is the lamp coming on in the first box: the back sheet warms from grey to amber and each layer's shadow appears from back to front.

## Storytelling

Each resume part is a boxed scene with its items at different depths.

| Resume part | Appears as |
| :--- | :--- |
| About | a hillside house with one lit window, the name on the mat and a note on a banner |
| Experience | a street receding in layers, one layer and one banner for each job |
| Projects | a night sky of paper lanterns hung at different depths, one for each project |
| Skills | a stand of trees, one tree per skill group, with the skills on hanging leaf tags |
| Education | a small school on a rise with steps, each step marked with a course and year |
| Contact | a harbour box where each moored boat carries a pennant with one link |

## Any person's content

A box takes seven layers. With many jobs the oldest share the rearmost layer as a list headed "earlier", and a single job is one row of houses under an open sky. Lanterns stop at twelve, after which a paper moon holds the remaining projects. A box whose section is empty or missing is taken off the shelf. No photo is used. A long name is cut smaller and spreads over two lines of the mat, and a long story moves from its banner to the mat below, where it can scroll. For right-to-left scripts the shelf runs from the right and banners are mirrored, and non-Latin lettering is printed on the paper instead of cut through it.

## Accessibility and fallback

With reduced motion layers do not shift and boxes change by a simple cut. Arrow keys pan and move between boxes, Tab reaches every banner and tag, so the keyboard covers it all. Screen readers get each box as a headed section with its items listed front to back. At 390px text on banners is at least 16px. If scripts or filters fail, the boxes are flat pictures with their text beneath.

## Not this

Not Shadow Puppets, one flat lit screen whose silhouettes the visitor moves about; here the paper is fixed and the eye moves. Not Glass Gradient, translucent sheets switched on and off, and not Floating Panels, where a camera flies between panes in a dark room. It must never become a pop-up book that opens and closes.
