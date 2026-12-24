---
id: 128
slug: star-chart
name: Star Chart
family: science
origin: draft
layout: canvas
navigation: pan
motion: inkdraw
storytelling: constellations
complexity: 2
compute: medium
---

# Star Chart

## Direction

Picture an engraved map of the night sky, printed in cream ink on deep blue and far larger than the screen. Curved grid lines cross it, a dotted path arcs from one side to the other, and stars of several sizes are scattered without any lines between them yet. Near the brightest star the person's name is lettered along a gentle curve, with one sentence beneath it in italics. The visitor takes hold of the sky and drags. Whichever group of stars comes to the middle of the view is joined up in front of them, line by line in the order the events happened, and then named in spaced capitals. Each group is one job or one project. Places already visited stay inked, so the chart slowly fills in as a record of the visit.

## Visual identity

- **Palette:** sky `#10254a`, deep vignette `#0a1730`, stars and ink `#f2ead2`, grid lines `#4d6a9c`, chosen constellation gold `#e0b65a`, the dotted year path `#c8705a`.
- **Typefaces:** Cinzel for constellation names in letterspaced capitals. Alegreya for notes, with its italic for star labels.
- **Texture and imagery:** stars as four and six pointed engraved marks in five sizes, a hairline grid, a compass cartouche in one corner and a ruled border. No photographic nebulae, no twinkling.

## Layout and navigation

The chart is one flat plane about four screens wide and two high. Dragging pans it, arrow keys pan it in steps, and a small round locator in the corner shows where the view sits on the whole sky. Jobs lie along the dotted path in date order; projects sit above and below it; skills form a hazy band crossing the chart. Clicking a star opens a short note beside it. On a 390px phone one finger pans, the view starts close enough that one constellation fills the width, and notes open as a sheet from the bottom.

## Signature interaction

Panning joins the dots. The lines are not there until the visitor brings a group to the centre, and they are drawn in time order, so the shape of each constellation is the order of that job's events.

## Motion

A constellation takes about 900 milliseconds to ink: each line starts at one star and runs to the next with a slightly uneven pen speed, then the name is lettered left to right. The authored moment is the first one, drawn around the name a second after load without the visitor touching anything. Panning has a short glide. Stars never pulse.

## Storytelling

Stars are single moments or skills, and a constellation is a set of them that belong together.

| Resume part | Appears as |
| :--- | :--- |
| About | the brightest star with the name beside it, opening the person's own paragraph |
| Experience | constellations strung along the dotted path, one per job, a star per achievement |
| Projects | smaller constellations off the path, each tied by a faint line to the job it came from |
| Skills | the hazy band: small labelled stars grouped in clusters by kind |
| Education | the constellation nearest the rising edge of the chart, with place and years |
| Contact | the compass cartouche, which also stays pinned in a corner of the view |

## Any person's content

A constellation needs two stars, so a job with a single line gets a role star and a place star. It shows seven at most; further points are in the note and not in the sky. Fifteen jobs lengthen the path and the chart widens to fit. With no projects that part of the sky is left absent and the plane shrinks. The band holds sixty skill stars, and when there are many more the extras are unlabelled and listed in the cluster's note. The sky needs no photo of anyone. A long name leaves the curve and sets as a straight two-line block. Right-to-left scripts run the path from right to left and place labels on the left of their stars, and non-Latin names are set without capitals or letterspacing.

## Accessibility and fallback

An "index of constellations" button opens a plain list, which is also what screen readers get in place of the canvas. Tab moves from one constellation to the next and inks it at once; the keyboard arrows pan freely. With reduced motion lines appear whole and the view jumps without gliding. The cartouche folds into one 44px button at 390px. If canvas is unavailable the list is the page.

## Not this

Orbital System puts planets in circles round the person and lands on one by zooming; this sky is flat and is dragged. Old Atlas is an antique sea map of real places with routes inked as they are travelled, and Transit Map has its coloured lines drawn from the start. No science-fiction starfield with drifting particles, and no horoscope symbols.
