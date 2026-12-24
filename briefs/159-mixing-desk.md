---
id: 159
slug: mixing-desk
name: Mixing Desk
family: machine
origin: new
layout: panels
navigation: knob
motion: glow
storytelling: patches
complexity: 3
compute: medium
---

# Mixing Desk

## Direction

A recording console under low studio light, charcoal metal with rows of round pots and small lamps. Along its lower edge runs the strip of cream tape that engineers write channel names on, and here it has the person's name in felt pen, then a sentence about them, then a skill under each channel. Every channel is one skill with a single level knob and a ring of lamps around it. To the right is the track sheet, a clipboard of jobs and projects. Turn a skill up and the work that leaned on it brightens on the sheet; turn it down and that work dims. Each job is also stored as a patch, a saved setting of all the knobs, and recalling one makes the pots turn themselves. No sound is needed.

## Visual identity

- **Palette:** console charcoal `#1e2023`, tape cream `#efe6cf`, lamp amber `#ffb347`, meter green `#63d37e`, peak red `#e5484d`, legend grey `#a9afb5`.
- **Typefaces:** Rajdhani for engraved panel legends, Caveat for the handwriting on the tape, Archivo for the track sheet.
- **Texture and imagery:** brushed metal as a faint horizontal gradient, knobs drawn as three concentric circles with a white index line, lamps as small discs with a blurred halo when lit.

## Layout and navigation

Three panels in one frame: the channel bank on the left with eight skills across, the master section in the middle holding the patch selector and a two-way switch between job patches and project patches, and the track sheet on the right. A knob is turned by dragging up or down on it, by the wheel, or with arrow keys. The large master selector clicks from one patch to the next. On a 390px phone the panels stack: master on top, a bank of four channels that swipes sideways, and the track sheet below.

## Signature interaction

Recalling a patch. Turn the master selector one click and every channel knob rotates at once to that job's setting: high for the skills it needed, low for the rest. The visitor sees the shape of a job as a pattern of lit rings before reading anything, then can nudge one knob to find other work sharing that skill.

## Motion

Light is the motion. Lamp rings fill clockwise as a knob rises, meters above each channel breathe gently around their level, and rows on the track sheet brighten or fade to match. The authored moment is the first patch recall, when all eight rings sweep together and settle one after another from left to right.

## Storytelling

Work is stored as patches; skills are the channels a patch sets.

| Resume part | Appears as |
| :--- | :--- |
| About | the start of the tape strip, and a first patch called "intro" with a short note |
| Experience | one patch per job, its story on the track sheet when the selector reaches it |
| Projects | patches on the switch's second position, each lighting only the skills it used |
| Skills | the channels themselves, grouped in banks with the group name engraved above |
| Education | a tape-labelled side rack of small modules, one per course, opened from the master |
| Contact | the output sockets on the master panel, each socket labelled with a link |

## Any person's content

A knob's position in a patch comes only from whether the person tagged that skill on that job: tagged is high, untagged is low, and nothing is self-rated. One bank shows eight channels; with many skills there are up to four banks, and beyond thirty-two the remainder merge into group channels. One job gives a single patch. If nothing is tagged, patches still open their stories and the rings stay dim. An empty section removes its control. No photo is needed. A long name continues along the tape in smaller writing, and long skill names wrap to two lines of tape. Right-to-left and non-Latin scripts replace the handwriting face with Noto Sans and number channels from the right.

## Accessibility and fallback

With reduced motion rings and meters jump to their values and nothing breathes. Each knob is a slider control with a name and value, and the selector is a list box, so the keyboard reaches every setting. Screen readers hear a patch as "skills used: budgeting, scheduling", not as knob angles. At 390px knobs are 56px across with a large drag area. With no scripts the track sheet prints in full.

## Not this

Not Control Panel, a dashboard of charts answering filters; this desk has no charts and its controls are turned. Not Radio Dial, one sweep across a band to find a station, and not Soft Touch, whose switches stay pressed. It must never demand audio, show fake level percentages or expect a musician.
