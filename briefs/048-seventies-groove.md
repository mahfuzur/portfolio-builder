---
id: 048
slug: seventies-groove
name: Seventies Groove
family: movement
origin: draft
layout: scenes
navigation: scroll
motion: fluid
storytelling: bands
complexity: 2
compute: medium
---

# Seventies Groove

## Direction

Five fat stripes run through the whole site like the paint along the side of a camper van: orange, rust brown, mustard, avocado and cream, always side by side. On the first screen they sweep in from the upper left, bend through a wide quarter circle and stack into half-circles, a sunrise, behind the person's name, which is set in heavy rounded italic lettering. One human sentence sits under it in a plain sans. From there the ribbon carries on down through every scene, curving round each block of text and leaving by another edge. As a section arrives its bands flow into the screen and one of them swells until it is wide enough to hold that section's words.

## Visual identity

- **Palette:** cream `#f3e3c3`, orange `#e2711d`, rust brown `#6b3a1e`, mustard `#e0a526`, avocado `#7a8b2e`, deep brown text `#2e1b10`.
- **Typefaces:** Shrikhand for the name and scene titles; DM Sans for text.
- **Texture and imagery:** the bands are flat colour with a slightly rough printed edge and a speckle of darker grain, like ink on uncoated paper. Corners are always arcs, never angles.

## Layout and navigation

Six full-screen scenes scrolled in sequence, one per section. The ribbon is a single group of SVG paths that enters each scene on one edge and exits on another, and each band belongs to a strand of the resume: cream for About and Contact, orange for Experience, brown for Projects, mustard for Skills, avocado for Education. In its own scene a band widens to as much as 60% of the screen and the text is set on it. On a 390px phone the ribbon runs down the left edge at 56px wide and sweeps across between scenes, and text sits on the widened band at full width.

## Signature interaction

The swell answers the scroll. Scroll gently and the bands move like slow syrup; scroll fast and a wave runs down the ribbon, each band bulging in turn. The visitor also learns the colour code without being told: after two scenes they know orange means work, and can see the Skills scene coming by the mustard widening at the bottom of the screen.

## Motion

Band widths and the control points of the ribbon's curves are driven by soft springs, so changes overshoot slightly and settle in about 800ms. A travelling wave of width is added in proportion to scroll speed. The authored moment is the sunrise on the first screen: the half-circles rise one band at a time from behind the horizon line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The cream band widens into a rounded panel beside the sunrise, holding two short paragraphs |
| Experience | The orange band swells across the scene and jobs sit along its curve on rounded pills |
| Projects | The brown band ties itself into loops, one project inside each, four loops to a scene |
| Skills | The mustard band splits into thin pinstripes, each one labelled with a group of skills |
| Education | The avocado band arches over the place, course and year like a painted rainbow |
| Contact | All five bands straighten and run off the right edge together, a link riding on each |

## Any person's content

A scene holds four jobs on the orange band; a person with many, fifteen for instance, gets further Experience scenes in a row with the band running on through them. Loops hold projects four to a scene in the same way. If a section is missing its scene is dropped and that band never widens, though it still runs in the ribbon. Long names shrink the lettering and wrap to two lines. Text on a band is capped at 80 words per item. No photo is used. Right-to-left scripts mirror the ribbon's path; non-Latin titles use Noto Sans at its heaviest weight.

## Accessibility and fallback

Text always sits on a band or panel with a contrast of at least 4.5 to 1: deep brown on cream, mustard and orange, cream on brown and avocado. Scenes are headed sections in order, and screen readers ignore the ribbon. Keyboard: Page Down and arrows move by scene. Reduced motion: bands are static at their widened size and nothing ripples. At 390px text is 16px. Without scripts the bands are a fixed background and all text is readable.

## Not this

Not River Journey, one blue course winding down a column and widening with experience; these are five parallel bands through separate scenes, coded by section. Not Art Deco, also a scrolled set of scenes, but strict, gold and symmetrical. It must never add a disco ball, tie-dye or peace signs.
