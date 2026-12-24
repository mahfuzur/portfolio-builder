---
id: 103
slug: skill-tree
name: Skill Tree
family: game
origin: new
layout: canvas
navigation: open
motion: glow
storytelling: talents
complexity: 2
compute: medium
---

# Skill Tree

## Direction

Most resumes start from jobs. This design starts from what the person can do and lets the jobs appear as evidence. A dark slate panel holds a tree of round nodes joined by thin channels, rising from a single root at the bottom centre. The root is the person: a name plate beneath it, one sentence about them engraved to the side. Three to five limbs climb from there, one for each area of ability, and divide into smaller nodes. Every node is lit, because every node is something they have really done, and the light reaches it by running up the channels like metal poured into a mould. Clicking a node opens a small plate beside it that says where the skill was learned and where it was used. The panel is larger than the screen and is dragged about.

## Visual identity

- **Palette:** slate `#14181d`, unlit channel `#2c343d`, amber glow `#ffb347`, glow core `#fff1d0`, text `#d9dee3`, study blue `#6fb7c9`.
- **Typefaces:** Marcellus for node names and the name plate, Karla for the writing on plates, Chivo Mono for years.
- **Texture and imagery:** each node is an engraved ring holding a simple line glyph from a set of twenty drawn for the template: a pen, scales, a gear, a ruler. Channels are three-pixel grooves. No swords, skulls or fantasy ornament.

## Layout and navigation

The tree is about two screens tall and one and a half wide, in four tiers: root, limbs, skills, specific methods. Drag to pan; a legend down the left edge jumps to each limb. A plate opens anchored to its node and the rest of the tree dims. On a 390px phone nodes are 48px, the view centres itself on whichever node is opened, and the plate becomes a sheet hanging directly under that node.

## Signature interaction

Each plate lists the jobs and projects that used the skill. Choosing one of those names lights every other node that same job touched and dims the rest, drawing the shape of that job across the tree. The visitor finds out which abilities travel together.

## Motion

Light is the only thing that moves. It flows along a channel at about 600 pixels a second when a node is opened, and lit nodes breathe very slightly, between 85 and 100 percent brightness over four seconds. The authored moment is the first load: light pours out of the root and climbs the limbs a tier at a time until the whole tree is lit.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The root node, its name plate, and the about paragraph on the root's plate |
| Experience | A rail of job chips along the bottom edge and the "used at" lines on every plate |
| Projects | Small diamond nodes hung by dotted channels from the skills they used |
| Skills | The tree: limbs are areas, nodes are skills, end nodes are specific methods |
| Education | Nodes ringed in blue were first learned in study; the plate names the course |
| Contact | A maker's plate fixed to the lower right corner of the frame, holding the links |

## Any person's content

Four skills make one limb with four nodes, a sapling, and that is fine. A limb shows nine nodes at most; with many more, a "plus" node opens a plate listing the remainder. Five limbs is the limit and further areas merge into one called "other". With no projects there are no diamonds. If the skills section is missing entirely, limbs are built from job titles and their duties become the nodes. An empty experience section hides the rail. No photo is used: the root shows initials in a ring. Long skill names wrap to two lines of eighteen characters and are given in full on the plate; plate text collapses after 80 words. The tree is symmetrical, so in right-to-left scripts only the plates change side and alignment.

## Accessibility and fallback

The tree is exposed to screen readers as a nested list with expanded states. By keyboard the arrow keys follow the channels, up to a child, down to the parent, sideways to siblings; Enter opens a plate and Escape closes it. With reduced motion the tree is lit at once and nothing flows or breathes. On a 390px phone every node is 48px. Without scripts the page is an indented outline with each plate's text beneath its skill.

## Not this

Not Node Graph, where nodes hang on springs with no root and no order. Not Circuit Board, where components are wired by traces and current follows the pointer. It must never show locked nodes, points to spend, levels or percentage bars: no skill here is given a score.
