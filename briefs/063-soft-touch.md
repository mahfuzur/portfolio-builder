---
id: 063
slug: soft-touch
name: Soft Touch
family: movement
origin: draft
layout: objects
navigation: hold
motion: bounce
storytelling: controls
complexity: 2
compute: light
---

# Soft Touch

## Direction

One pale surface, the colour of unglazed porcelain, lit from the upper left. Everything on it is the same material pushed out or pressed in: pillowed buttons with a bright edge and a shaded edge, and shallow wells sunk into the surface where text sits as if engraved on a dial. There are no lines or borders and almost no colour; form comes from two shadows alone. The largest raised plate bears the person's name and a sentence about them. Around it, each standing apart, are the controls: round push buttons, a rocker, a row of small keys. They behave like hardware. Hold a button for a moment and it sinks until it clicks and stays down, and the display well lights with what that button stands for.

## Visual identity

- **Palette:** surface `#e6e9ef`, light edge `#ffffff`, shadow edge `#b9c0cc`, text `#3b4252`, quiet text `#6b7386`, lamp orange `#f08a4b` for the small indicator on a latched control.
- **Typefaces:** Quicksand for labels on and beside controls. Nunito Sans for text inside wells.
- **Texture and imagery:** every shape is made from a pair of shadows, light above left and dark below right, reversed and inset for wells. Pictograms on buttons are embossed SVG in the surface colour. The lamp is a 6px dot.

## Layout and navigation

A field of separate objects on one surface that does not scroll on a wide screen: the name plate upper left, a large display well on the right, up to six section buttons clustered under the plate, and a contact rocker at the lower right. Pressing and holding a button for half a second latches it and puts its section in the display; like the presets on an old radio, latching one releases the other. Items inside the display are small keys, held the same way. On a 390px phone the buttons form a three by two grid of 96px pads above the display.

## Signature interaction

The hold. A button's depth follows the finger: it sinks over 450ms while a ring around it fills. Let go early and it springs back with a wobble. Hold through and it clicks, stays down and lights its lamp as the previous button pops up. Each choice costs half a second, which makes the visitor choose on purpose.

## Motion

Springs with overshoot. A released button rises two pixels past rest and settles; the neighbour it frees bounces twice; text in the well lifts into place with a small rebound. The authored moment is switching on: all buttons start pressed in, then pop up one after another from left to right.

## Storytelling

A physical control for each part, and what it shows in the display well.

| Resume part | Appears as |
| :--- | :--- |
| About | The name plate, plus a first button latched on arrival showing a paragraph |
| Experience | A push button; the well lists jobs as small keys, and a held key shows its detail |
| Projects | A push button; projects are raised tiles, and the held one sinks to tell its story |
| Skills | A push button; skills are pills, each area gathered in its own shallow well |
| Education | A push button; the well shows a short engraved list like a rating plate |
| Contact | The rocker switch; held over, it raises the links as ordinary keys |

## Any person's content

A button exists only for a section with content, so the cluster holds three to six and an empty section leaves no dead control. The well shows eight job keys; with many more, a small rocker pages through them. Photos are not used. A long name widens the plate and wraps to two lines; a label over twelve characters moves from the button face to beneath it. Long paragraphs scroll within the well under an inset shadow. Right-to-left scripts mirror the arrangement but keep the light at upper left, and non-Latin scripts take a rounded sans of their own.

## Accessibility and fallback

This style is known for weak contrast, so text is dark slate at about 8 to 1 and state is never shown by shadow alone: a latched control has its lamp and the word "on". Controls are real buttons with a pressed state for screen readers. From the keyboard, Enter or Space latches at once with no hold, and a "tap to latch" setting does the same for touch. With reduced motion nothing bounces. At 390px pads are 96px. Without scripts each section sits open in its own well.

## Not this

Not Glass Gradient, which is translucent sheets over colour. Not Mixing Desk, a dark console of faders and lit meters, one strip per skill. Not Darkroom, where holding develops a print slowly; here a hold latches a switch. Never grey text on grey, and never a control whose state must be guessed.
