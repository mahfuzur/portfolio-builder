---
id: 131
slug: rock-strata
name: Rock Strata
family: science
origin: new
layout: column
navigation: scroll
motion: parallax
storytelling: strata
complexity: 2
compute: light
---

# Rock Strata

## Direction

Start at ground level. A strip of pale sky, a line of turf, and standing on that line the person's name with one sentence about them. Scroll, and the page goes underground. What follows is a single measured column of rock, drawn the way a field geologist logs a cliff: bands stacked in order, each filled with its own hand-drawn pattern of dots, dashes, bricks or crosses, and a ruled scale down one side marked in years. The newest work lies just under the soil and the oldest at the bottom. A band is as thick as the time it took, so a ten-year post is a deep bed and a summer contract is a thin seam. Projects are fossils caught in the band where they happened, and a wavy line marks any break.

## Visual identity

- **Palette:** paper and sky `#f0ead8`, ink `#24211d`, sandstone ochre `#d6b074`, shale blue-grey `#8792a0`, clay red `#a8553a`, bedrock `#3c3a44`.
- **Typefaces:** Vollkorn for band titles and text. Saira Condensed for the year scale, pattern key and range labels.
- **Texture and imagery:** SVG pattern fills in ink over flat colour, one pattern per band, cycling through six rock types. Fossils are simple line glyphs: a coiled shell, a leaf, a fish spine, a segmented shell. Band edges are slightly irregular. No photographs of rock.

## Layout and navigation

One column, 760px at most, with the year scale on its left edge and a narrow range chart on its right: a vertical bar for each skill, spanning the bands in which it was used. Text sits on a paper plate inside each band. The visitor scrolls down through time, and every tick on the year scale is also a link. On a 390px phone the scale shrinks to a 28px rail and the range chart folds into a line of chips inside each band reading "in use here".

## Signature interaction

The range chart answers the rock. As a band reaches the middle of the screen, the bars of the skills in use at that time darken and the rest fade, so the visitor can see a skill begin deep down, run up through four bands and stop, or carry on to the surface.

## Motion

Three planes move at different rates. Band edges and text travel with the scroll, the pattern inside each band lags a little so the rock seems to sit behind a window, and the fossils run slightly ahead. The shift is never more than 40px. The authored moment is breaking ground: the sky stays behind at half speed while the turf line rises over it.

## Storytelling

Time runs downward and to scale, and each kind of resume entry has its own geological form.

| Resume part | Appears as |
| :--- | :--- |
| About | the surface: name, one sentence, and the topsoil band with the person's own paragraph |
| Experience | the strata, one band per job, thickness set by its length in years |
| Projects | fossils embedded in the band of the job they came from, each with a label |
| Skills | the range chart: a vertical bar per skill across the bands that used it |
| Education | the crystalline basement at the foot of the column, with place and years |
| Contact | the key under the column, which explains the patterns and lists the person's links |

## Any person's content

A year is 120px, but no band is thinner than 220px, so text always fits. One job gives a single deep bed between soil and basement; fifteen give a long column, and the year scale helps the visitor jump. A band draws four fossils, and when a job has many more projects the others are named in its text. With no projects no fossils are drawn. A missing education section removes the basement and the key closes the column; no skills removes the range chart and the text widens. Nothing here calls for a photo. A long name wraps upward into the sky. Right-to-left scripts swap the scale and the range chart, and non-Latin text uses a fallback serif.

## Accessibility and fallback

The column is plain articles in order, newest first, so it reads correctly with scripts off. All three planes scroll as one under reduced motion. From the keyboard the year ticks form a skip list of links. Screen readers are told each skill's range in words, "used in three posts, from 2014 to now", in place of the bar. At 390px nothing overflows sideways and chips are 44px tall.

## Not this

Not Ocean Depths, a descent through water in chapters that are not chronological and not to scale. Not Fossil Dig, where the visitor brushes one square by hand, and not Tree Rings, which counts years outward from a centre. It must never become a brown-tinted timeline, and it has no cartoon dinosaurs.
