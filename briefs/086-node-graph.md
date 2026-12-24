---
id: 086
slug: node-graph
name: Node Graph
family: screen
origin: new
layout: canvas
navigation: dragobj
motion: physics
storytelling: nodes
complexity: 3
compute: medium
---

# Node Graph

## Direction

A career is a set of connections, so draw the connections. On a pale grid that can be panned in any direction floats a web of nodes joined by thin lines. The largest node, in the middle, bears the person's name with one sentence set beneath it. Linked to it are indigo squares for employers and places of study; from those hang orange diamonds for projects, and around everything cluster small green dots for skills, each tied to whatever used it. Nothing is fixed in place. The web holds its shape through springs and mutual repulsion, breathes slightly as it settles, and reacts when touched. Take hold of any node and pull: its neighbours follow, the lines stretch, and on release the whole thing swings back to rest.

## Visual identity

- **Palette:** ground `#f3f5f7`, ink `#1b2230`, employer indigo `#4a55c7`, project orange `#ef8a3c`, skill green `#3fa37a`, link grey `#b7bfca`.
- **Typefaces:** DM Sans for node labels and the reading card; DM Mono for dates on links.
- **Texture and imagery:** a faint dot grid every 24px so panning is visible. Nodes are flat shapes with a 2px ink outline: a circle for the person, squares for organisations, diamonds for projects, dots for skills. Shape carries kind, so colour is never the only cue.

## Layout and navigation

The graph lives on an unbounded canvas. Dragging empty space pans, the wheel or a pinch scales the view, and dragging a node moves it against its springs. Clicking a node selects it: its direct links darken, everything else fades, and a reading card opens at the right edge with the story. A "fit" button recentres. On a 390px phone the canvas fills the screen, the card is a bottom sheet, and an outline button lists every node as text.

## Signature interaction

Pull a skill away from the web. Everything that used it is dragged along on taut, darkened lines while the rest stays behind, so the visitor has asked "what goes with this?" with one hand. A double-click pins the node where it is dropped, and two or three pinned skills spread the graph into a map of how they overlap.

## Motion

Motion is simulated, not keyframed: damped springs on links, repulsion between nodes and a weak pull to the centre. A released node overshoots once and settles within a second, and the simulation sleeps when still. The authored moment is the start, when every node sits stacked on the person and the web bursts outward and finds its shape in two seconds.

## Storytelling

Every item is a node, and every relationship a line.

| Resume part | Appears as |
| :--- | :--- |
| About | The centre node: name and sentence, with the person's account in its card |
| Experience | Square nodes linked to the centre, one per employer, labelled with role and years |
| Projects | Diamond nodes hanging from the employer or the person they belong to |
| Skills | Green dots linked to every job and project that used them |
| Education | Square nodes with a dashed outline, linked to the skills first learned there |
| Contact | A ring of link icons fixed to the centre node, and the foot of every card |

## Any person's content

The graph is built from tags, so an untagged skill links straight to the centre and never floats loose. A missing section just means fewer nodes; with no projects there are no diamonds. Up to sixty nodes are shown; with many more, the least connected skills gather into a "more" node per area that opens when clicked. One job makes a small star, which still works. No photo is needed. A long name wraps inside the centre node, which grows to fit, and long labels are cut at 24 characters with the full text in the card. Right-to-left scripts need only the card moved to the left; non-Latin labels use Noto Sans.

## Accessibility and fallback

Reduced motion lays the graph out once, already settled, and dragging moves nodes without spring-back. Tab visits nodes in story order, arrow keys move along links, and Enter opens the card, so a keyboard needs no dragging. Screen readers are given the outline: each node with its kind and a list of what it connects to. At 390px nodes have a 44px hit area. Without scripts or canvas the outline is the page.

## Not this

Not Skill Tree, a fixed branching diagram that unlocks from a root; here nothing has a set position or order. Not Transit Map, whose lines and stations are drawn once and stay put. Unlike Molecule Model the graph is flat and has dozens of nodes, not a handful in three dimensions. It must never become a hairball of unlabelled dots.
