---
id: 163
slug: oscilloscope
name: Oscilloscope
family: machine
origin: new
layout: onescreen
navigation: knob
motion: scanline
storytelling: signals
complexity: 2
compute: medium
---

# Oscilloscope

## Direction

A bench instrument in a putty-coloured steel case: on the left a round-cornered glass screen ruled with a faint measuring grid, on the right a column of chunky knobs with engraved legends. A bright green dot crosses the screen from left to right, over and over, leaving a glowing line that fades behind it. When the page opens the beam writes the person's name in connected strokes above a calm sine wave, and a line of small green text along the screen's lower edge says one thing about them. Each part of the resume is a signal on its own channel, and its shape comes from the data: plateaus for jobs, spikes for projects. The knobs decide what is seen: how much time fits across the screen, and how much detail is drawn.

## Visual identity

- **Palette:** case putty `#cdc6b4`, screen black-green `#06150e`, phosphor trace `#6dfb9a`, grid line `#1f5a3c`, knob body `#2b2a27`, legend red `#c5432b`.
- **Typefaces:** Share Tech Mono for on-screen readouts, Saira Condensed for panel legends and knob scales.
- **Texture and imagery:** the trace is a canvas line with a blurred copy beneath for bloom and a fading tail. The grid has ten by eight divisions with small ticks on the centre lines. Knobs are fluted circles with a white pointer.

## Layout and navigation

One fixed screen at every size. Four knobs do everything. CHANNEL clicks through six positions, one per resume part. TIME sets how many years span the screen. POSITION slides a vertical cursor along the trace to pick an item. DETAIL sets how much of that item is written in the readout, from a title to the full text. Knobs turn by dragging, by the wheel, or with arrow keys. On a 390px phone the screen takes the top half and the knobs sit beneath in a two-by-two block, each with plus and minus buttons.

## Signature interaction

Opening up the timebase. At the widest setting the experience channel is a single stepped outline of a whole career. Turn TIME and the steps spread apart until one job fills the screen and smaller ripples on its plateau become visible, each a project done there.

## Motion

The beam sweeps left to right about twice a second, redrawing the trace, with brightness decaying behind it like phosphor. Changing channel blanks the screen for one sweep, then the new signal is drawn from the left edge. The authored moment is the opening, when a flat line jumps into the strokes of the name. The trace shivers slightly on each knob click.

## Storytelling

Each resume part is a channel carrying its own kind of signal.

| Resume part | Appears as |
| :--- | :--- |
| About | channel 1, a steady sine under the beam-written name, with a note in the readout |
| Experience | channel 2, a stepped trace with one plateau per job, as wide as its years |
| Projects | channel 3, a row of pulses placed in time, one pulse for each project |
| Skills | channel 4, a comb of labelled peaks grouped by kind, all the same height |
| Education | channel 5, a rising ramp with a marker at each course completed |
| Contact | channel 6, a flat idle trace with the person's links listed in the readout |

## Any person's content

Trace shapes come from dates and counts only; height never stands for quality. One job is a single wide plateau. With many jobs, say fifteen, the widest view merges plateaus narrower than a tenth of a division until TIME is turned. Pulses that would overlap stack into one taller marker that lists its projects. A channel whose section is missing is skipped by the selector, which then has fewer positions. No photo is needed. The beam can only write Latin capitals, so a long name is written smaller across two rows, and a name in a non-Latin script is shown as readout text in Noto Sans Mono. In right-to-left scripts the readout aligns right and time still runs left to right.

## Accessibility and fallback

With reduced motion the trace is drawn whole and stays put, with no sweep, tail or shiver. Each knob is a slider with a spoken name and value, so the keyboard reaches everything, and number keys 1 to 6 change channel. Screen readers receive the readout as plain text and a list of every item on the channel. At 390px readout text is 16px and wraps freely. Without scripts the six channels print as sections.

## Not this

Not Radio Dial, a sweep through static to find stations; nothing is hidden here and every knob has a scale. Not Boot Screen, menus on a monitor worked by arrow keys, and not TV Channels, programmes with a test card. It must never draw random noise posing as data.
