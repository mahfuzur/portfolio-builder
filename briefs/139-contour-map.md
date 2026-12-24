---
id: 139
slug: contour-map
name: Contour Map
family: science
origin: draft
layout: geomap
navigation: pan
motion: fluid
storytelling: peaks
complexity: 3
compute: medium
---

# Contour Map

## Direction

A walker's map with the colour taken out: cream paper and brown contour lines, close together where the ground is steep and wide apart where it is gentle, with every fifth line drawn darker. The country shown does not exist. It is raised from the person's career, one mountain for each job, joined by a ridge that runs from the valley where they started to the high ground of the present. The sheet's title block carries their name and one sentence about them, as a real sheet carries the name of its district. Small triangles mark summits, and each summit is something achieved. The lines are not quite still. They shift like the surface of slow water, and the visitor moves across the sheet by dragging it from peak to peak.

## Visual identity

- **Palette:** paper `#f4efe1`, contour brown `#a9713d`, index contour and ridge path `#6b4423`, water `#6fa3bf`, woodland tint `#cfdcb8`, lettering ink `#26231f`.
- **Typefaces:** Sorts Mill Goudy italic for mountains, water and slope names. Cabin for summit labels, heights in years and the title block.
- **Texture and imagery:** contours rendered by a shader from a height field, with a dashed ridge path, triangle summits, small square huts and blue tarns. A ruled border with a scale bar. No hill shading in grey, no photographs, no brand of outdoor gear.

## Layout and navigation

The sheet is a map several screens wide. Dragging pans it with a little drift after release, and that is the main way to travel; a "next summit" control and the arrow keys follow the ridge path in date order. A locator in the corner shows the whole range. Choosing a summit opens its note. On a 390px phone one finger pans, the title block collapses to a strip showing the name, a 44px "next summit" button sits at the bottom, and notes rise as a sheet.

## Signature interaction

Crossing a pass. Between two mountains the ridge dips to a saddle, and the note there says how the person got from one job to the next. Skills are lettered along the contours of the slope where they were first used, so climbing toward a summit reads them in the order they were gained.

## Motion

A slow term in the height field makes every line drift a pixel or two over several seconds, the way a still pond moves, and pauses when the tab is hidden. Panning carries a viscous glide. The authored moment is arrival: as a summit reaches the centre, its rings draw in and settle around the triangle like ripples played backward.

## Storytelling

The land is the career laid out in space, earliest in the valley and latest on the heights.

| Resume part | Appears as |
| :--- | :--- |
| About | the title block, and the note at the newest summit where the view opens |
| Experience | mountains, one per job, with a triangle for each achievement on its top |
| Projects | huts on the slopes of the mountain whose job they belonged to |
| Skills | names lettered along the contours at the height where each skill came in |
| Education | the valley and its tarn, where the dashed path begins |
| Contact | the margin note that reads "corrections to this sheet may be sent to" |

## Any person's content

Height is years, never merit. One job is one mountain with several summits and no passes, on a sheet a single screen wide. Fifteen make a long range along a winding ridge, and the locator shows it all. A mountain carries five triangles; when a job has many more achievements they are listed in the summit note. A missing education section starts the path at the foot of the first mountain. With no skills the slopes are unlettered, and with no projects there are no huts. The sheet carries no photo. At twenty characters a line, a long name wraps in the title block. Right-to-left scripts run the ridge from right to left, and joined scripts are set straight on a tangent, not bent along a curve.

## Accessibility and fallback

Summits, passes and huts are buttons in route order, so Tab or the keyboard arrows walk the ridge and the map pans to each. Screen readers get that route as an ordered list. With reduced motion the contours are frozen and the map jumps without gliding. Lettering never drops below 13px, even at 390px. Without a shader a static contour drawing and the list are shown.

## Not this

Not Weather Map, where a slider moves systems over fixed land: here time is laid out as ground and nothing is scrubbed. Not Trail Profile, a route seen side-on as a line of climbs, and not Old Atlas, an antique sea chart of real places. It must never rank the person by altitude or look like an outdoor clothing advert.
