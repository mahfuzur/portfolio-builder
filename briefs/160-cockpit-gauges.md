---
id: 160
slug: cockpit-gauges
name: Cockpit Gauges
family: machine
origin: new
layout: radial
navigation: layers
motion: mechanical
storytelling: instruments
complexity: 3
compute: medium
---

# Cockpit Gauges

## Direction

A pilot's instrument panel, photographed square-on in the mind: grey crackle-finish metal, six round dials in a ring around one larger dial, each behind glass with a screwed bezel. Most of them are dark. The big central instrument is alive, a compass card whose rim lists the parts of the person's story, and a riveted plate above it is stamped with their name and a short sentence introducing them. Below the ring is a row of guarded toggle switches. Flip one and a set of instruments wakes: lamps come up behind the faces, needles lift off their stops, and that layer of the resume can be read around the dials. Several sets can be live together. It has the calm of well-made equipment, built so that one glance tells you what matters.

## Visual identity

- **Palette:** panel grey `#2a2d30`, dial face `#0d0e0f`, markings ivory `#f1eee3`, needle orange `#ff7a1a`, range green `#58b368`, placard yellow `#f2c230`.
- **Typefaces:** B612 for dial lettering, placards and text, B612 Mono for drum counters and years. Both were drawn for legibility on flight decks.
- **Texture and imagery:** dials are SVG with tick rings, arcs and a needle on a hub. Bezels carry four slotted screws, glass has one curved highlight, and switch guards are bent wire drawn as a single stroke.

## Layout and navigation

Everything is arranged around the centre dial, with the six smaller instruments at even angles and the switch row beneath. The switches are layers: Flight Log, Routes, Systems, Training and Radio each power their own instruments, and switching one off darkens them again. Selecting a tick on a live dial swings its needle there and shows that item in the dial's readout window. On a 390px phone the central dial spans the width, the switches pin to the bottom edge, and live instruments stack two abreast beneath the compass.

## Signature interaction

Reading two layers at once. With Flight Log and Routes both on, a second needle in ivory appears on the log dial and points to the job each chosen project belonged to. The visitor cross-checks work against time the way a pilot scans across instruments, and switches off whatever they do not need.

## Motion

Needles behave like weighted metal: they swing past the mark, come back and settle within half a second. Switches snap, drum counters click round one digit at a time, and a small striped flag drops across any instrument with nothing to report. The authored moment is power-up on first load: lamps warm, then every needle sweeps to full scale and returns in turn, clockwise round the ring.

## Storytelling

Each resume part is an instrument set brought up by its own switch.

| Resume part | Appears as |
| :--- | :--- |
| About | the central compass and name plate, with a longer note in the readout window |
| Experience | Flight Log, a clock-faced dial whose rim is years and whose arcs are jobs |
| Projects | Routes, one tick per project round the bezel and a three-line readout |
| Skills | Systems, a cluster of small gauges, one per group, reading years in use |
| Education | Training, a single dial with a tick for each course and its year on the drum |
| Contact | Radio, a set of frequency windows that each show one labelled link |

## Any person's content

Needles report only facts the person supplied, years and counts, and never a self-rating. A dial holds twenty ticks comfortably; with many projects the Routes dial gains an inner ring, and past forty the oldest gather under one tick marked "earlier". One job draws a single arc on the log and the dial still reads properly. A switch whose section is empty is missing from the row, and its instruments are replaced by blank plates. No photo is fitted. A long name wraps to two lines on the plate, long readout text scrolls in its window, and right-to-left or non-Latin scripts are set in Noto Sans with the switch row ordered from the right while dials keep turning clockwise.

## Accessibility and fallback

With reduced motion needles and drums move straight to their values and the power-up sweep is skipped. Switches are real toggle buttons and each dial's ticks form a list, so the keyboard works every instrument with Tab, Space and the arrow keys. Screen readers hear each set as a heading with its items, not as angles. At 390px switch targets are 48px wide. If scripts fail, the five sets print as sections under the name.

## Not this

Not Watch Movement, a single mechanism that scrolling winds; here separate instruments are switched on in sets. Not Control Panel, which is a flat dashboard, and not Oscilloscope, one screen fed by channels. It must never show alarms, crashes or military markings, and never grade the person on a dial.
