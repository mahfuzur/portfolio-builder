---
id: 109
slug: cinema-marquee
name: Cinema Marquee
family: stage
origin: new
layout: poster
navigation: open
motion: flicker
storytelling: features
complexity: 2
compute: light
---

# Cinema Marquee

## Direction

Night, and the front of a small-town picture house stands on the screen as one tall composition. Across the top a canopy sign carries the person's name in letters made of separate bulbs, a few of them dim or dead. Under it, on the white letter-board where titles go, movable black capitals spell one sentence about them, spaced a little unevenly, as if set by hand from a ladder. Below the canopy are glass doors, a ticket window, and on either side a row of framed poster cases lit from above. Every poster advertises a job or a project as a feature now showing, with an invented title treatment, a drawn scene and a credit block along the bottom. Click one and it comes off the wall at full size.

## Visual identity

- **Palette:** night brick `#1b1420`, bulb warm `#ffd27a`, bulb hot `#fff6dc`, neon red `#e23d4b`, letter-board cream `#f3ead7`, teal trim `#2d8c8a`.
- **Typefaces:** Poiret One supplies the single-stroke skeleton that the bulbs follow, Staatliches sets the letter-board and credit blocks, Limelight is for poster titles.
- **Texture and imagery:** bulbs are small radial gradients with a soft bloom. Posters are generated: a title seeds one of ten flat two-colour compositions with halftone shading. Wet pavement at the foot reflects the canopy.

## Layout and navigation

The facade is a single sheet scaled to fit a wide screen without scrolling: canopy, letter-board, doors in the centre, three poster cases each side, pavement. Everything opens in place. A poster enlarges from its case and the doors open on a lobby card. On a 390px phone the facade is taller than the screen and is scrolled from canopy to pavement, with the cases in two columns down a side wall.

## Signature interaction

Clicking the letter-board resets it. The person supplies up to three sentences, and the capitals are swapped one at a time until the next sentence stands, as an usher changes the programme. A visitor who clicks twice has read three different true things about the person.

## Motion

Bulbs carry a small random jitter in brightness, under ten percent, and dead ones occasionally try to light. Clicking a dead bulb makes it catch. The red "showing" sign buzzes, and a poster case blinks once as its poster opens. The authored moment is power-on: a dark canopy, then bulbs catching in a ragged run from left to right over a second and a half, two of them failing.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The letter-board sentence, and a lobby card behind the glass doors holding the paragraph |
| Experience | Posters to the left under "now showing": role as the title, employer as the studio line |
| Projects | Posters to the right under "also showing", each with its own drawn scene |
| Skills | The credit block at the foot of every poster, and a brass programme frame beside the doors |
| Education | The foundation stone at the corner of the building, carved with school and year |
| Contact | The ticket window, where each link is printed on a ticket |

## Any person's content

Cases are built only for items that exist, and the facade is recomposed to stay balanced: one job gets a single large case beside the doors. Six features fit the front; with many more, a side passage takes a second row up to twelve, and the remainder go on a "full programme" sheet inside the doors. No section left empty leaves an empty frame. No photo is needed, since every poster is generated from its title. A long name closes up its bulbs to a six-pixel spacing, then wraps to two rows under a taller canopy. The letter-board holds three rows of 28 characters; a longer sentence continues on the lobby card. Scripts with joined letters are set as a continuous neon tube instead of bulbs, and right-to-left scripts reverse the order of the cases.

## Accessibility and fallback

With reduced motion every bulb is steadily lit and nothing buzzes or chases. No element flashes more than three times a second in any mode. The name is a real heading for screen readers, and each poster is a button labelled with role and employer. By keyboard, Tab visits the board, doors, posters and ticket window; Enter opens and Escape closes. At 390px posters are 160px wide. Without scripts the facade is a still drawing over a plain list of features.

## Not this

Not Neon Signs, a brick wall of tube signs that buzz on when approached. Not Screening Room, a streaming-style catalogue crossed with arrow keys. Unlike Theatre Stage the visitor stays outside on the street. It must never copy a real film poster or studio emblem, and never print star ratings or review quotes the person did not supply.
