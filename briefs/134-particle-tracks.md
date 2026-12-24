---
id: 134
slug: particle-tracks
name: Particle Tracks
family: science
origin: new
layout: canvas
navigation: open
motion: particle
storytelling: events
complexity: 3
compute: medium
---

# Particle Tracks

## Direction

Physicists once photographed collisions in tanks of liquid, and the prints they studied are strange and beautiful: fine pale threads on black, some dead straight, some bending in long arcs, some winding inward to a point. This design is one of those prints, wide enough to drag across. A straight beam enters from one side, and wherever it strikes, a spray of tracks fans out. Each strike is a job or a project, and each track is something that followed from it. A scanner's card clipped to the corner of the print carries the person's name and one sentence about them in pencil. Small registration crosses and a strip of frame data along the edge complete the picture. Until the visitor opens an event, it is only a bright knot on the film.

## Visual identity

- **Palette:** film black `#121110`, track cream `#efe7d3`, faint track `#6f6a5f`, marking-pencil yellow `#f0c544`, marking-pencil red `#e0523f`, card paper `#e9e2cf`.
- **Typefaces:** Space Mono for frame data and track labels. Karla for the text on cards. Caveat for the scanner's pencilled rings and notes.
- **Texture and imagery:** tracks are strings of tiny dots, not solid lines, with slight grain. Curvature and length vary by track kind. Yellow rings and arrows look hand drawn over the print. No atoms, orbits or equations.

## Layout and navigation

The print is a plane about three screens wide with the beam running along its middle and events spaced along it in date order. Each event is a button. Opening one plays its tracks from the vertex, labels their ends and unfolds a card beside it, all in place on the film; several can stay open. Dragging pans to the rest. On a 390px phone the print pans sideways only, each vertex has a 44px touch circle, and the card covers the lower half as a sheet.

## Signature interaction

An opened event is read by the shape of its tracks. A track key on the card explains them: long arcs are lasting results, tight spirals are skills picked up, a V that starts from empty space is a later project that came out of this one. Choosing a key entry brightens every track of that kind across the print.

## Motion

When an event opens, five to nine points leave the vertex at different speeds and lay down dotted trails. Straight ones are gone in a moment, spirals wind in and stop after a little over a second. Once drawn, a track stays still. The authored moment is on load: the beam crosses the frame from the edge and the first collision fires unprompted.

## Storytelling

The beam is the person's path, and every collision along it is an event with consequences.

| Resume part | Appears as |
| :--- | :--- |
| About | the scanner's card: name, one sentence, and the person's own paragraph on its back |
| Experience | primary events on the beam line, one per job, in date order |
| Projects | secondary vertices downstream of a job, or a V in open film for independent work |
| Skills | the track key, where each skill group has its own kind of track |
| Education | parallel straight tracks at the beam's source, one per qualification |
| Contact | the frame data strip along the edge, ending in the person's links |

## Any person's content

An event draws three to nine tracks. If there are many more outcomes, the card lists them and the film stays clear; if fewer than three, faint unlabelled tracks fill out the spray so nothing false is named. One job gives one event on a print a single screen wide, with panning off. Fifteen lengthen the print, and a row of frame marks along the bottom shows position. A missing skills section means one track style and no key. No photo of the person appears on the film. A long name makes the card taller, and long event titles wrap at eighteen characters. In right-to-left scripts the beam enters from the right and the card moves to the opposite corner.

## Accessibility and fallback

Events are buttons that report open or closed, and Tab visits them in date order from the keyboard. Opening moves focus into the card and Escape returns it. Screen readers get an ordered list of events with their outcomes. With reduced motion tracks are drawn whole at once and the beam does not travel. The sheet's close control is 44px at 390px. Without canvas the events are a list of headings that expand.

## Not this

Not Node Graph, a springy network the visitor pulls about. Not Flow Field, where thousands of particles drift constantly and bend to the pointer: here particles move only while an event is opening, and what remains is a record. Not Star Chart either, whose lines join fixed stars. It must never become a glowing science-fiction display.
