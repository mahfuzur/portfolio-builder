---
id: 185
slug: sky-hours
name: Sky Hours
family: nature
origin: new
layout: scenes
navigation: scrub
motion: float
storytelling: hours
complexity: 2
compute: medium
---

# Sky Hours

## Direction

Nine tenths of the screen is sky. A thin dark strip of land lies along the bottom with a few rooftops and a line of poplars, and above it the air does all the work. When the page loads it is six in the morning: bands of mist lie low, the sun is half over the horizon at the left, and the person's name is set in the pale upper air with one sentence beneath. The sun is the control. Drag it along its arc and the day advances, the sky changing colour all the way, and at each of six hours a different kind of cloud forms and brings a chapter with it. After sunset a moon takes over the arc, and the last chapter is read under stars.

## Visual identity

- **Palette:** dawn peach `#f6c9a8`, noon blue `#5fa8dc`, dusk violet `#6b4c8a`, night `#101a33`, cloud white `#fbf7f0`, land and dark text `#1d2430`.
- **Typefaces:** Spectral for the name and chapter text, Work Sans for hour labels and links.
- **Texture and imagery:** the sky is a vertical gradient that shifts between the four sky colours. Clouds are generated: overlapping soft circles for heaped cloud, long blurred strokes for high streaks, rows of small lozenges for ripples. Land is one flat silhouette. No photographs.

## Layout and navigation

Six full-screen skies in sequence, each with its text in the upper left on a 34rem measure. The visitor scrubs: the sun is dragged along a dotted arc from one horizon to the other, six hours are marked on it, and letting go between two settles on the nearer. Clicking a mark goes straight there. On a 390px phone the arc is flatter, the sun is a 48px handle, and text keeps the upper three fifths.

## Signature interaction

Dragging the sun by hand. Shadows on the land swing as it moves, and the clouds at each hour are built from the person's content: at noon every job is one tower, in mid-afternoon every project is one rippled row. Two people never get the same sky.

## Motion

Clouds drift across at a few pixels a second, each at its own pace, rising and sinking very slightly. Text never moves. During a scrub one hour's clouds thin while the next gather, always drifting and never popping in. Sunrise on load is the authored moment: the sun lifts by its own height and the mist parts around the name.

## Storytelling

Each hour has its own cloud and its own chapter.

| Resume part | Appears as |
| :--- | :--- |
| About | Six in the morning: low mist, with a paragraph in the clear air above |
| Experience | Noon: tall heaped towers, one per job; choosing a tower shows that job |
| Projects | Three in the afternoon: rippled rows, one row and one entry per project |
| Skills | Six in the evening: long high streaks lit pink, a skill group along each |
| Education | Nine in the morning: small separate clouds, one per place of study |
| Contact | Ten at night: a clear sky, a moon, and links set low near the horizon |

## Any person's content

Noon holds six towers. With many more jobs the middle of the day widens, and the arc gains stops at eleven and at one. A missing section removes its hour from the arc; the sun passes through and the colours still run unbroken. Long paragraphs scroll inside their scene with a fade above the land. A long name wraps to three lines. The sky asks for no photo. Text switches from dark to light at dusk to hold contrast. The arc mirrors for right-to-left scripts so that progress follows the reading direction, and non-Latin scripts use system faces.

## Accessibility and fallback

The sun is a slider whose value is read out as an hour and a chapter name, and the left and right keyboard arrows move it one stop. Screen readers find all six chapters as headed sections in order. With reduced motion clouds hold still and the sky cross-fades on release. At 390px the marks on the arc are 44px targets. Without scripts the chapters stack down a dawn-coloured page.

## Not this

Moon Phases covers a month with a band of moons and a sweeping shadow edge; this covers one day. Four Seasons turns a year by scrolling, and things grow in it. Weather Map is a chart of fronts and pressure lines. It must never use sky photographs, and the text must never ride on a cloud.
