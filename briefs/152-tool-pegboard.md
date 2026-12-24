---
id: 152
slug: tool-pegboard
name: Tool Pegboard
family: place
origin: new
layout: objects
navigation: dragobj
motion: physics
storytelling: tools
complexity: 2
compute: medium
---

# Tool Pegboard

## Direction

The back wall of a small workshop: a sheet of perforated hardboard painted workshop green, with a hand tool hanging on every hook and its outline painted behind it in white, the way a careful maker marks where things live. Each tool is one of the person's skills. Lift a hammer off its hook and it swings from wherever you grabbed it; the bare outline it left now shows a paper tag saying where that skill was used. A strip of masking tape across the top of the board carries the person's name in marker pen, and a note taped beside it holds one sentence about them. Below the board runs a wooden bench shelf with a clipboard, a few finished pieces and a labelled drawer.

## Visual identity

- **Palette:** board green `#3f6b5c`, painted outline white `#f4f1e6`, bench wood `#b98a55`, tool steel `#c3c7c9`, handle red `#c8452f`, ink and shadow `#1f2320`.
- **Typefaces:** Saira Stencil One for the stencilled section words on the board, Patrick Hand for tags and tape, Barlow for the longer text on dockets.
- **Texture and imagery:** a regular grid of peg holes drawn as a repeating dot pattern, tools as flat two-tone SVG silhouettes with one highlight, kraft paper tags on string, and drop shadows that lengthen as a tool swings out.

## Layout and navigation

The page is a field of separate objects on one wall, grouped under four stencilled words, with the bench along the bottom. The visitor drags things: tools, the clipboard, the pieces on the shelf. On a 390px phone the board is two hooks wide and scrolls down, tools are dragged with a finger, and a single tap on any tool shows its tag without lifting it.

## Signature interaction

Taking a tool down. While held it hangs as a pendulum from the grab point and can be swung or carried to the bench. Let go near its outline and it swings back onto the hook; let go anywhere else and it drops to the bench and stays there. The empty outlines left behind show which skills the visitor cared about.

## Motion

Rigid-body physics drives every object: gravity, swing, damping, a small clatter and rebound on the bench. The authored moment is the first tool the visitor releases, which overshoots its hook, rocks three times and settles while the neighbours sway in sympathy. Nothing moves until something is touched.

## Storytelling

Skills lead, and the rest of the resume is kept on the bench beneath them.

| Resume part | Appears as |
| :--- | :--- |
| About | a handwritten note taped to the top corner of the board, beside the name tape |
| Experience | job dockets on the bench clipboard, one sheet per job, flipped by dragging up |
| Projects | finished pieces standing on the shelf, each with a ticket tied to it |
| Skills | the tools on the hooks, each outline tag naming where the skill was used |
| Education | a framed certificate hanging from two hooks at the right edge of the board |
| Contact | the bench drawer, pulled open by its handle to show labelled links |

## Any person's content

Tool shapes are stand-ins, not pictures of the skill: a fixed set of twenty-four silhouettes is assigned by the skill's name, so "triage" gets a spirit level as readily as "welding" does. The board holds thirty tools; with many more, skills are grouped and a group hangs as one tool roll that unrolls when dragged down. One job means one docket. An empty section removes its object, so with no projects the shelf holds only the clipboard. No photo is needed. A long name runs onto a second strip of tape, long tag text wraps to four lines and then continues on the docket, and right-to-left or non-Latin scripts flip the tag strings to the other side and use a Noto face.

## Accessibility and fallback

Under reduced motion tools do not swing; a chosen tool lifts straight off and its tag fades in. Every tool, docket and shelf piece is a focusable button, so keyboard users press Enter to take a tool down and again to hang it back. Screen readers hear a list of skills with their "used at" notes, then the jobs, with no mention of hammers. At 390px all targets are at least 44px. Without scripts the page is a plain list of skills and jobs.

## Not this

Not Gravity Room, where every word on the page falls and nothing has a home; here each tool has an outline it returns to. Not Instant Photos, a table of loose prints to flick about, and not Insect Cabinet, whose specimens are pinned and never move. It must never imply the person works with their hands.
