---
id: 153
slug: trail-profile
name: Trail Profile
family: place
origin: draft
layout: spine
navigation: scrub
motion: camera
storytelling: waypoints
complexity: 2
compute: light
---

# Trail Profile

## Direction

Guidebooks to long walking routes print a side view of the whole path: a single line rising and falling over the distance, with huts, passes and viewpoints marked along it. This design is that drawing for a working life. A brown ridge line crosses the screen above a pale green fill, a red walker marker stands on it, and the visitor drags the marker along. We begin close in at the trailhead, where a wooden signpost carries the person's name and a single sentence about them, then the view pulls back to show the entire route in one glance. Each stage is a job, each hut a period of study, each cairn a project. Height is never a score: a climb is as tall as the stage was long, nothing more.

## Visual identity

- **Palette:** map paper `#f2eee3`, ridge line brown `#7a4b2a`, slope fill `#cfdcb8`, water and sky notes `#5b8fb0`, walker and waypoint red `#d1402c`, text `#2a2a26`.
- **Typefaces:** Alegreya Sans for labels and stage names, Alegreya for the waypoint notes, Overpass Mono for years and distances.
- **Texture and imagery:** fine hatching under the ridge, small pictograms for hut, cairn, spring and signpost, dashed lines for side paths, and a faint grid of year columns, all SVG line work in two weights.

## Layout and navigation

One line carries everything. On a wide screen the profile runs the full width through the middle of the page, with the open waypoint's note on a card beneath the marker. The visitor scrubs: dragging the walker, or dragging anywhere along the line, moves through time. Tick marks under the line jump straight to a waypoint. On a 390px phone the profile is pinned as a band across the top third and scrubbed with a thumb, while the note for the nearest waypoint fills the space below and changes as the marker passes.

## Signature interaction

Stopping. While the marker is dragged quickly the view stays wide and only names pass by. Slow down near a waypoint and the view moves in on it, the hatching sharpens, and the note opens. Let go between waypoints and the walker strolls on to the next. The spacing of the stops shows the pace of a career.

## Motion

The camera does all the moving: it tracks the walker sideways, pulls back when the drag is fast and pushes in when it slows, always easing over about 400ms. The authored moment is the opening pull-back from the signpost to the full route, lasting two seconds, as stage names appear from left to right.

## Storytelling

Each resume part is a kind of waypoint on the same line.

| Resume part | Appears as |
| :--- | :--- |
| About | the trailhead signpost, with the name and one sentence |
| Experience | stages between passes, one per job, labelled with role, place and years |
| Projects | cairns on side paths that branch from the stage they belong to |
| Skills | the pack list beside the note, gaining items as each stage is completed |
| Education | huts on the route, drawn at the years they happened, with what was studied |
| Contact | the end-of-trail register, a small box on a post holding the person's links |

## Any person's content

One job gives a single climb; fifteen jobs compress the horizontal scale, and the pull-back view merges stages shorter than a year into one named section that splits apart when the camera moves in. Each stage shows three cairns, and with many projects a fourth marker reads "more on this stage" and lists them. A missing section leaves no waypoint: with no education there are no huts. No photo is needed. Between stages the line dips by a fixed amount, so a long career never climbs off the page. A long name wraps onto a second signpost board and long notes scroll in the card. For right-to-left scripts the trail runs from right to left with the trailhead on the right, and non-Latin labels fall back to Noto Sans at the same size.

## Accessibility and fallback

With reduced motion the camera does not travel: the route stays at full width and the chosen waypoint is ringed. The marker is a slider control, so the keyboard moves it with the arrow keys, and Home and End go to the trailhead and the register. Screen readers are given the waypoints as an ordered list with dates, not a description of hills. At 390px nothing needs sideways scrolling. Without scripts the list sits under a static profile.

## Not this

Not Contour Map, which looks down on summits from above and is panned in two directions; this is a side view on one line. Not Editing Timeline, where a playhead crosses stacked tracks of clips, and not Rock Strata, which digs downward through layers. It must never rank jobs by altitude.
