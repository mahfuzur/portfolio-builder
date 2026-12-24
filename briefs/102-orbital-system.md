---
id: 102
slug: orbital-system
name: Orbital System
family: game
origin: draft
layout: radial
navigation: zoom
motion: spin
storytelling: planets
complexity: 3
compute: medium
---

# Orbital System

## Direction

Seen from above the plane of its orbits, a small star system turns slowly on a field of faint stars. The star at the centre is the person: their name is set on an arc around it and one sentence runs on a second arc beneath, like the legend on a brass orrery. Up to six bodies circle on thin drawn rings, each one a section, each with its own size, banding and pace. Scrolling or pinching does not travel down a page. It zooms. Aim at a planet, keep going, and the view falls toward it until the curve of its surface fills the lower half of the screen and the section's words stand along the horizon. Moons are the items inside a section, and each can be visited in turn.

## Visual identity

- **Palette:** space `#0b1026`, star gold `#f5c95b`, orbit line `#3a4a7a`, text `#e8ebf5`, rust planet `#c9643f`, teal planet `#4fb3a5`.
- **Typefaces:** Josefin Sans in spaced capitals for labels on the rings, Spectral for text read on a surface, Azeret Mono for the small year marks beside moons.
- **Texture and imagery:** planets are flat discs with two or three bands and a shadowed side, drawn on a canvas. The star field is a seeded scatter of single-pixel dots at three brightnesses. No nebula pictures, no spacecraft.

## Layout and navigation

The star sits at the centre with rings at even spacing: Education innermost, then Experience, Skills as a belt of rocks, Projects, and Contact as a comet on a long tilted path. The wheel or a pinch zooms toward the pointer; clicking a body locks the aim on it. On a 390px phone the rings are drawn as tilted ellipses so all fit the width, a row of chips along the bottom aims at each body, and a double tap zooms a level.

## Signature interaction

Landing. Past a certain zoom the planet's spin slows, its horizon rises from the bottom of the screen, and its moons line up above it as a labelled row. Tapping a moon sets it overhead and prints its story on the ground. The visitor learns how much each part of a life weighs, because a planet's size follows the amount written about it.

## Motion

Everything revolves. Inner bodies orbit faster, the quickest in about forty seconds; bands drift across each planet; moons circle. Once a body is aimed at, the whole system counter-rotates so the target holds a fixed bearing. The authored moment is the opening: all bodies begin in a straight line beside the star, then spread onto their orbits over three seconds while the name arc appears.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The star itself; zooming into it sets the about paragraph across its disc |
| Experience | The largest planet, with one moon for each job, the newest orbiting closest |
| Projects | A ringed planet whose ring is divided into one labelled segment per project |
| Skills | A belt of rocks between two orbits, clumped by area, one skill a rock |
| Education | A small inner planet with a named crater for each qualification |
| Contact | A comet whose tail is a list of links, labelled at every zoom level |

## Any person's content

One job is one moon. Eight moons can orbit; with many more, such as fifteen, the rest form a ring of small moons that is listed in full on the surface. The belt holds forty skills. An empty section leaves no body and the remaining rings re-space evenly, so no orbit is ever vacant. There is no photo: the star is drawn. A long name extends its arc to 300 degrees and then takes a second, wider arc. Surface text shows 120 words, then more on request. Scripts that join their letters or run right-to-left do not bend well on a curve, so for those the name is set on a straight line beneath the star and surface text is aligned right.

## Accessibility and fallback

With reduced motion the orbits freeze in a readable arrangement and zooming becomes a cross-fade between the three depths. By keyboard, Tab cycles bodies in orbit order, Enter lands, Escape lifts off, and plus and minus zoom. Screen readers get a plain navigation list of the bodies and each surface as a headed section; the canvas is hidden from them. On a 390px phone the chips are 44px. If the canvas fails, a still diagram links to the sections as text below it.

## Not this

Not Star Chart, a flat sky that is panned and where lines are drawn between fixed points: there nothing orbits. Not Tree Rings, which is also radial and zoomed but reads years outward in one fixed order. It must never turn into a space game with ships, and never show invented astronomical figures.
