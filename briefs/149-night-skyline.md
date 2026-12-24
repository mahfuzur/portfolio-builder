---
id: 149
slug: night-skyline
name: Night Skyline
family: place
origin: new
layout: strip
navigation: hover
motion: glow
storytelling: buildings
complexity: 2
compute: light
---

# Night Skyline

## Direction

Dusk, looking across a river at a town. The sky runs from indigo overhead to a band of ember at the horizon, and against it the buildings are flat dark shapes with rows of unlit windows. In the sky at one end, in thin geometric capitals, is the person's name, and under it one sentence about them. The town carries on sideways beyond the screen. Its tallest towers are jobs, a floor for each thing done there; the smaller structures between them are projects; and in front of them all stands one little house with a single window, which is home. Pass the pointer over a building and its windows come on from the ground floor upward, each floor adding a line to the story, while their reflections lengthen on the water below.

## Visual identity

- **Palette:** upper sky `#1b1f3b`, horizon ember `#e8875a`, building silhouette `#0e1020`, warm window light `#ffd27a`, cool window light `#bfe3ff`, teal window light `#7fd6c2`.
- **Typefaces:** Josefin Sans for the name in the sky and short rooftop signs. Mulish for the story panel.
- **Texture and imagery:** silhouettes with varied rooflines: flat, stepped, pitched, a dome, a crane on anything still in progress. Windows are small rectangles with a soft bloom when lit. The river is a darker band with broken reflections.

## Layout and navigation

The town is one horizontal band along the lower two thirds of the screen, moved sideways by wheel, drag or arrow keys. Hovering is how it is read. A hovered building lights floor by floor and a panel in the sky above it fills with the job, one line per floor; moving the pointer up or down picks out the matching line. Three light swatches sit on the near bank. On a 390px phone the band swipes sideways, a tap lights a building and docks its panel at the top, and no building is narrower than 72px.

## Signature interaction

The bank's three swatches are switches. Each window colour stands for a family of skills, and choosing one lights every window of that colour across the whole town at once. The visitor sees where a kind of skill has lived: in one tower, or in every building back to the old quarter.

## Motion

Light is what changes. Floors come on 80 milliseconds apart with a soft bloom, and when the pointer leaves they dim over a second and a half, so a trail of fading buildings follows it along the river. The authored moment is at load: the sky darkens a shade, and the one window in the little house comes on first.

## Storytelling

Newest work stands nearest the name, and the town gets older as the visitor travels along it.

| Resume part | Appears as |
| :--- | :--- |
| About | the small house in front, whose single window opens the person's own paragraph |
| Experience | towers, one per job, a floor for each achievement and a rooftop sign for the employer |
| Projects | lower structures beside the tower of their job: a bridge, a clock tower, a hall |
| Skills | window colours in three families, and the swatches on the bank that light them |
| Education | the old quarter at the far end, with pitched roofs and a dome |
| Contact | a lighthouse past the old quarter, also reachable from a fixed link in the corner |

## Any person's content

A tower has one to twelve floors. A job with no points is a single storey with one window showing the role; when a job has many more than twelve, the top floor is a penthouse that lists the others. Height means the number of lines, never rank. One job gives a town of house, tower and lighthouse. Fifteen lengthen the band, and a thin outline along the top shows position. With no projects there are no low structures; a missing education section leaves out the old quarter; with no skills every window is warm and the swatches are absent. The sky holds a name and never a photo, and a long name wraps to two lines. Right-to-left scripts start the town at the right.

## Accessibility and fallback

Focus lights a building as hover does. From the keyboard, left and right move between buildings and up and down between floors. Screen readers get each building as a heading with a list of its floors. With reduced motion all of a building's windows switch on together and nothing fades. Panel text is 16px at 390px. Without scripts a still skyline sits above the same sections.

## Not this

Neon Megacity is a city too, but a future one of signage passing in layers with glitches. Shopfront Street is walked at eye level past painted shop windows, and Open City Map looks straight down. Never rank a life by tower height, and never imitate a real city's skyline.
