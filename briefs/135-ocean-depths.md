---
id: 135
slug: ocean-depths
name: Ocean Depths
family: science
origin: new
layout: depth
navigation: scroll
motion: float
storytelling: zones
complexity: 2
compute: medium
---

# Ocean Depths

## Direction

The page is a dive. It opens at the waterline on a bright day, with the person's name resting on the surface and one sentence about them just beneath it, wavering slightly as if seen through shallow water. From there the only way is down. The colour of the water changes continuously, from turquoise through blue to a black with no light in it at all, and the descent is divided into the zones that oceanographers name: sunlight, twilight, midnight, the abyss and the sea floor. Each zone is a chapter with its own light and its own animals drifting at several distances. Recent work is near the surface where it can be seen clearly. The skills are far below, where the only light is what living things make for themselves.

## Visual identity

- **Palette:** surface turquoise `#5ec4c9`, sunlight blue `#1f7fa8`, twilight `#123c63`, midnight and dark text `#07101f`, living light `#7df2d0`, pale text `#eef6f5`.
- **Typefaces:** Fraunces for chapter titles and the name. Nunito Sans for text. Martian Mono for the depth gauge.
- **Texture and imagery:** animals are flat silhouettes drawn in code: lens-shaped fish in shoals, bell-shaped jellies, one large whale shape far off, worm tubes on the floor. Fine drifting specks at three sizes. No bubbles lettering, no treasure, no cartoon faces.

## Layout and navigation

Each zone is built from stacked planes: far water, middle-distance silhouettes, near animals and specks, and the text plane in front, with cards on tinted plates so contrast holds at every depth. The visitor scrolls down. A slim gauge fixed to the right edge names the zones, marks the current depth, and its ticks are links. On a 390px phone the planes drop to three, animals are fewer, cards run the full width and the gauge is a 24px rail of dots.

## Signature interaction

Holding still in the dark. In the midnight zone every skill is a point of light carried by a drifting animal, unlabelled while the page is moving. When the visitor stops scrolling, the animals come closer, gather by kind and show their names. Scroll again and they scatter. Divers observe the same way.

## Motion

Everything alive drifts: shoals follow slow curves, jellies rise and sink a few pixels, specks fall at different rates on each plane. Text plates do not move. The authored moment is the crossing from twilight into midnight, where the last daylight fades from the top of the screen and the living lights come on one after another.

## Storytelling

Depth stands for how far back and how fundamental something is, and each named zone holds one part.

| Resume part | Appears as |
| :--- | :--- |
| About | the surface: name on the waterline and the person's own paragraph in the shallows |
| Experience | the sunlight zone, one card per job, hung at increasing depth |
| Projects | the twilight zone, each project beside a different animal's silhouette |
| Skills | the midnight zone, where every skill is a living light that gathers by kind |
| Education | the abyss, with slow pale animals and a card per qualification |
| Contact | the sea floor, where a lit research lander carries the person's links |

## Any person's content

A zone is as long as its content: each job adds roughly half a screen, so one job is a short swim and fifteen make a long sunlight zone that the gauge helps to cross. The gauge is marked by zone, not by a count. The midnight zone shows forty lights, and when there are many more, each kind becomes a shoal whose names are listed when the visitor stops. A missing section shortens its zone to an unlabelled stretch of water so the darkening stays even. The dive uses no photo. A long name wraps along the waterline, and long paragraphs keep to sixty characters a line. Right-to-left scripts move the gauge to the left and align cards to the right.

## Accessibility and fallback

Zones are sections with headings and the skill lights are an ordinary list, so screen readers never depend on the animals. Gauge ticks are links reachable from the keyboard. When reduced motion is set, every animal holds its place and only the water colour changes. At 390px text plates keep a contrast of at least 4.5 to 1. Without scripts or canvas the gradient and all the text remain.

## Not this

Aquarium keeps everything in a single tank on one screen, where a fish is called over by holding the glass. Rock Strata goes down too, but through solid ground, in date order and to scale, and Night Train slides its scenery sideways. This must never become a children's under-the-sea scene, and the dark must never cost legibility.
