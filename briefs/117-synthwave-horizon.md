---
id: 117
slug: synthwave-horizon
name: Synthwave Horizon
family: stage
origin: draft
layout: scene3d
navigation: scroll
motion: camera
storytelling: horizons
complexity: 3
compute: heavy
---

# Synthwave Horizon

## Direction

A flat plain ruled with a glowing grid runs out to a horizon where a huge striped sun sits half set, with low wireframe mountains to either side. It is the future as the 1980s pictured it, built here as a real three-dimensional scene that a camera can travel through. Hanging in the sky over the road, in chrome capitals with a pink light beneath them, is the person's name; under it one sentence in a thin brush script, like a signature across a poster. Scrolling drives the camera forward along the centre line. The ground curves gently away, so the first horizon drops out of sight and another rises, and each brings a section: its heading as a chrome sign standing on the plain, its content on tall translucent boards beside the road.

## Visual identity

- **Palette:** night `#140a2b`, sun magenta `#ff3f81`, sun yellow `#ffd13b`, grid cyan `#2ee0e6`, dusk purple `#7a2fbf`, chrome white `#e8edf6`.
- **Typefaces:** Audiowide for chrome headings, Yellowtail for the script line and small accents, Exo 2 for everything read on the boards.
- **Texture and imagery:** the grid plane fades into distance fog. The sun's slats are cut by a shader. Chrome is a gradient, dark below an imagined horizon and bright above. Mountains are triangulated noise in outline. No cars, no palm trees.

## Layout and navigation

One road with up to six horizons spaced along it. Scroll position is the camera's distance down the road, and each section has a resting point where the camera slows and turns a little toward the boards, which stand alternately left and right. Dots at the top right count the horizons passed. On a 390px phone the camera rides higher, boards stand in the middle of the road facing it one at a time with text at 17px, and the scene renders at half resolution.

## Signature interaction

Cresting. Because the plain is a shallow curve, the next section is truly hidden until the camera gets near. The sun changes at each horizon, sitting lower with more slats cut away, until at the last it has gone and the road is under stars. The visitor reads the career as one evening's drive.

## Motion

The camera does the moving: a forward travel bound to scroll with a little inertia, a slight bank toward each board, a slow rise at every crest. Grid lines stream underneath. The authored moment is the opening, where the camera starts low on the grid behind the name, lifts through the letters, and leaves them in the sky.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The name and sentence in the sky, and one board at the first horizon with the paragraph |
| Experience | A run of roadside boards at the second horizon, one for each job, newest first |
| Projects | Wireframe monuments on the plain, an arch, a tower, a pyramid, each with a plaque |
| Skills | Gantry signs across the road, one for each group, its skills listed like destinations |
| Education | A milestone at the roadside for each qualification, with school and year |
| Contact | A lit sign under the stars at the last horizon, carrying the links |

## Any person's content

Four boards are in view at a resting point. More jobs lengthen that stretch of road, up to ten boards; with many beyond that, earlier jobs share one board as a list. A single job gets one large board. A missing section removes its horizon, shortens the road. No photo or portrait appears anywhere. A long name scales to 80 percent of the width and then breaks into two stacked rows. Boards hold seventy words, and long text opens in a flat reading panel over the scene. The chrome finish is a mask applied to any face, so names in non-Latin scripts keep it; the brush script is Latin only. Right-to-left boards align right and start on the left of the road.

## Accessibility and fallback

Board text is ordinary page text placed over the scene, so it can be selected, and screen readers meet the sections in order as headed regions. With reduced motion the camera does not travel: each horizon is a still frame, changed by a short fade. Keyboard users go from resting point to resting point with the arrow or Page keys. At 390px one board shows at a time. Where three-dimensional drawing is unavailable, a gradient sky, a flat sun and a perspective grid sit behind plain panels.

## Not this

Not Neon Grid, where flat modules float over a grid and light up when approached. Not Island Realm, in which a figure walks a path. It must never become a driving game, and never copy the cover art of any record or game.
