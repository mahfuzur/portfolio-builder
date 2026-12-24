---
id: 098
slug: side-scroller
name: Side-Scroller
family: game
origin: new
layout: strip
navigation: gamepad
motion: parallax
storytelling: stages
complexity: 3
compute: medium
---

# Side-Scroller

## Direction

Press right and a small figure in a red coat starts walking. The world is one long horizontal band of cut-paper scenery: sky, far hills, a line of buildings, the ground, and tufts of grass that pass close to the eye, each layer sliding at its own speed. Before the walk begins, a wooden arch over the path bears the person's name, and a banner strung beneath it carries one sentence. Beyond the arch the route runs through stages, a home meadow, a school on a hill, a street for each job, a workshop yard, and ends at a post box. Signposts stand beside the path and parcels float above it. Walking past a signpost opens its text in the caption area overhead. Nothing chases the walker and there is nowhere to fall.

## Visual identity

- **Palette:** sky `#bfe3f2`, far hills `#8fb7c9`, grass `#5c8a4e`, earth `#7a5a3c`, coat red `#e8553d`, ink `#23303a`.
- **Typefaces:** Baloo 2 for stage titles and signposts; Nunito Sans for captions.
- **Texture and imagery:** flat vector shapes with a paper grain and soft shadows between layers. The walker is twenty pixels of coat, scarf and satchel with no face, so it can be anyone; the coat takes the person's accent colour. No other game's characters, props or scenery.

## Layout and navigation

The band is 420px tall and letterboxed mid-screen, with the caption area above and a progress rail below marking each stage. A gamepad's stick or pad walks left and right and its south button jumps; arrow keys and Space match them. Jumping only reaches parcels, which hold extras. Clicking a stage on the rail walks there automatically. On a 390px phone the band is 200px tall at the top, captions fill the middle, and two arrow buttons and a jump button sit at the bottom.

## Signature interaction

The satchel. Each stage has skill badges lying on the path, and the walker picks them up in passing; they fill a row beside the rail. Open the satchel and the badges are sorted by the stage where each was first found, which shows where every skill in the person's list was learned.

## Motion

Parallax across five layers: sky fixed, hills at a tenth of walking speed, buildings at half, ground at full, foreground grass at one and a half. The walker has a six-frame stride. The authored moment is a stage change, when the far layers cross-slide to new colours while the ground runs on unbroken under the walker's feet.

## Storytelling

The walk is divided into stages.

| Resume part | Appears as |
| :--- | :--- |
| About | The home meadow: the arch, the banner and a first signpost in the person's words |
| Experience | One street stage per job, with a signpost for each thing done there |
| Projects | A workshop yard stage: one crate per project, opened by walking past |
| Skills | Badges collected along the way and sorted in the satchel |
| Education | The school on the hill, second stage, with a signpost per course |
| Contact | The post box at the end: reaching it opens the links |

## Any person's content

Stages are generated from sections, so a missing section shortens the walk and the rail. A job stage carries four signposts and anything more is read from the last one. With many jobs, fifteen or more, each street is narrower and the oldest share a single "early roads" stage. Extras in parcels are optional, and none of the resume is placed where a jump is required. No photo is used, and the walker has no face to match. A long name spans the arch on two lines. For right-to-left scripts the walk runs from right to left and controls mirror; non-Latin signposts use Noto Sans.

## Accessibility and fallback

With reduced motion the layers lock together and stage changes cut. Holding one key walks the whole route, and the rail is a keyboard list that jumps to any stage, so no timing or dexterity is needed. Each signpost's text goes to a live region for screen readers, and a "read as page" link gives all of it at once. At 390px buttons are 56px. Without scripts or canvas the stages print as headed sections.

## Not this

Shopfront Street is a painted high street strolled past with no game, character or pick-ups. Eight-Bit Arcade is built from single fixed screens in chunky pixels. On Night Train the scenery passes a passenger; here the visitor steers and can turn back. Do not copy a known platform hero or world, and put no enemies or pits between a reader and the text.
