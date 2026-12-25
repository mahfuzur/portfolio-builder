# Voxel World

A small country built from painted cubes, floating on a pale sky and seen from a fixed corner. Each region holds one part of the résumé and has a landmark with a few cubes missing. Set a cube and that part of the text appears. Full brief: [089-voxel-world](../../briefs/089-voxel-world.md).

## What a visitor does

- Goes from region to region with the buttons along the top, or by pressing a region in the scene.
- Presses an outlined place to set a cube there, and presses it again to lift the cube out. "Set a cube" in the tray does the next one.
- Presses the signpost, or "Read it all", to open a region's whole text without building.
- Digs: presses the ground to lift cubes, and looks for the spots that glint. "Set down" puts lifted cubes anywhere on that region, "Refill" returns them all.
- Drags sideways, or uses the two arrows, to turn the model a quarter turn.
- Finishing regions moves the day on: morning, noon, late light, dusk.

By keyboard, every outline, signpost and button can be reached with Tab. The ground is one stop too: the arrow keys move a marker, Enter lifts or sets a cube.

## What it shows

| Region | Comes from | A cube is |
| :--- | :--- | :--- |
| Meadow | the name and first sentence on the signboard; `basics.label`, `location`, `summary`, `extras.why` | part of the house |
| Terraced hill | `work`, one terrace a job, newest at the top | a marker stone; with three jobs or fewer, highlights have a marker of their own |
| Workshop grove | `projects`, one hut each | the roof of a hut |
| Ore ridge | `skills`, one coloured vein each, and `extras.how` | the missing piece of a vein |
| Stone ring | `education`, one standing stone each | the top of a stone |
| Harbour | `email`, `url`, `profiles`, and `extras.next` | the lamp; the gap in the jetty |
| Under the ground | `interests`, `extras.outside`, `extras.sideProject` | |

- A region with nothing to show is left out and the slab is shorter. `how` and `next` move to the meadow when their own region is missing.
- No landmark needs more than six cubes. Longer lists share them.
- With more than eight jobs, the older ones share the lowest terrace. The grove holds nine huts, and a signpost lists the rest.
- A name with long words gets a wider signboard.

On a wide screen the tray stands beside the text. On an upright tablet it is a bar along the foot, and the text sits beside its heading. On a phone the scene takes the top half and the tray stays under the thumb.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which regions exist. The order round the slab does not change. Without `about` the meadow keeps its signboard but has no house. |
| `buried` | `true` or `false` | Whether anything lies under the ground. |
| `colors.sky` | a six-digit hex colour | The sky in the morning; the other three times of day are mixed from it. |
| `colors.grass`, `earth`, `stone`, `water` | a six-digit hex colour | The cubes, and every lighter or darker one mixed from them. `earth` is also the tray. |
| `colors.signal` | a six-digit hex colour | The cube in hand and the harbour lamp. |

A value that is not valid is ignored.

## Without 3D

The page is sent as ordinary sections with the slab drawn flat, and stays that way without scripts or WebGL 2. The same page is one press away from the first screen. With reduced motion the scene still shows, with every region complete, no opening and no movement between regions.

## Files

`model.js` turns the résumé into regions and cubes to set, `world.js` places every cube, `mesh.js` shapes them, `scene.js` is the camera, light and digging, `sky.js` the four times of day, `Live.jsx` the page with the scene, `Plain.jsx` the page without it.

Fonts: Silkscreen and Lexend (SIL Open Font License), loaded at build time and served from your own site.

## Not done yet

- Silkscreen and Lexend cover Latin letters only. Other scripts use the visitor's own system font, on the signboard too.
- The design's own words ("Terraced hill", "Set a cube") are English only.
- On a phone the regions are named by their section ("Work", "Skills") on the buttons; the region's name is in the panel.
- Turning the model can put a landmark behind a neighbour. Its outlines are then drawn faintly through what hides them.
