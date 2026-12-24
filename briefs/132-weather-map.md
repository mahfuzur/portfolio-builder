---
id: 132
slug: weather-map
name: Weather Map
family: science
origin: new
layout: geomap
navigation: scrub
motion: fluid
storytelling: fronts
complexity: 3
compute: medium
---

# Weather Map

## Direction

Forecasters draw the sky as a chart: thin curved pressure lines, a letter at the middle of each system, and fronts as heavier lines edged with small triangles or half circles. Here that chart is drawn over an invented coastline, and the weather is a working life. A title box in the corner names the person, gives one sentence about them and states the year the chart is valid for. Along the bottom runs a time slider. As the visitor drags it, systems build over one town, hold there, weaken and give way to the next, with the pressure lines bending and rejoining all the while. Every system is a job. Every front that swings out from it is a project. A plain-language synopsis beside the map says what was happening that year.

## Visual identity

- **Palette:** chart paper `#f3f1e8`, sea tint `#dbe6ea`, land tint `#e6dfc4`, pressure-line ink `#2c3440`, cold front blue `#2f5fb3`, warm front red `#c8432f`.
- **Typefaces:** Chivo for place names, system letters and the title box. Chivo Mono for the synopsis and the year stamps on the slider.
- **Texture and imagery:** a coastline generated from the person's name so no real country is implied, station circles at each town, and a wind rose in one corner. Single-weight lines. No sun, cloud or raindrop icons.

## Layout and navigation

The map takes the left two thirds of a wide screen and the synopsis panel the right third. The slider spans the full width beneath both, ticked in years, with a large handle. Dragging it is the main control; clicking a front or a station opens its text in the synopsis. The map itself does not pan. On a 390px phone the map sits on top at just over half the height, the slider becomes a 56px strip under it, and the synopsis follows below.

## Signature interaction

Drag through time and one system hands over to another. Where two jobs overlapped, two centres share the map and their lines merge. The wind rose grows with the slider, each spoke a skill group lengthening as it is used, so the visitor sees what the person's prevailing direction became.

## Motion

Pressure lines are contours of a moving field, so they slide, stretch and reconnect like slow water and lag half a second behind the handle. Fronts advance with a soft curl. The authored moment is on load: the slider runs by itself from the first year to the present in three seconds, the whole career crossing the map once, then hands over.

## Storytelling

Each period of work is a pressure system with a place, a span of years and the fronts it sent out.

| Resume part | Appears as |
| :--- | :--- |
| About | the title box and the present-day synopsis shown when the slider rests at now |
| Experience | pressure systems, one per job, centred on a station named for the employer |
| Projects | fronts leaving a system in the year they finished, labelled with the project name |
| Skills | the wind rose, a spoke per skill group that lengthens as the slider moves |
| Education | the first ridge to form at the left end of the slider, over the home station |
| Contact | the "issued by" box in the lower corner of the chart |

## Any person's content

One job is a single system that stays over its station while its fronts come and go. With fifteen jobs, or many more, only the current system and its neighbours are labelled, so the map never crowds. Gaps appear as open water with a few slack lines and no comment. With no projects no fronts are drawn, and a missing skills section removes the wind rose. Entries without dates are spaced evenly and the slider is marked in steps. The title box holds no photo, only a name that wraps when long, and long text scrolls inside the synopsis. The slider runs from right to left for right-to-left scripts, and the title box moves to the top right.

## Accessibility and fallback

The slider is a native range control: keyboard arrows move one step, Home and End go to the ends. Each step updates the synopsis, a polite live region, so screen readers hear the content and never the drawing. With reduced motion the chart is redrawn still at each step and the opening run is skipped. The handle is 56px at 390px. If scripts fail, every synopsis prints as a dated list under one static chart.

## Not this

Contour Map is the other map of lines, but its land is fixed and the visitor pans between summits with no time control. Sky Hours scrubs a full sky through one day, and Editing Timeline drags a playhead over tracks of clips. Never a forecast app, and never storms standing for bad years.
