---
id: 085
slug: data-viz
name: Data Viz
family: screen
origin: draft
layout: radial
navigation: hover
motion: morph
storytelling: charts
complexity: 3
compute: medium
---

# Data Viz

## Direction

One drawing holds the whole career. In the centre of a pale sheet stand the person's name and a sentence about them, and around those words run three concentric rings read clockwise as time. The inner ring is divided into arcs, one per job, each as long as the job lasted. Dots on the middle ring mark projects at the dates they happened. The outer ring carries thin arcs for skill areas, spanning the years in which each was used. It looks like a careful newspaper graphic in teal, ochre and brick. Move the pointer onto any arc and the chart reshapes: that slice opens to fill half the circle, the others squeeze aside, and a reading panel beside the chart tells the story.

## Visual identity

- **Palette:** sheet `#f7f4ee`, ink `#22252b`, teal `#1f8a8a`, ochre `#d99a2b`, brick `#c4533a`, slate blue `#4c62a8`. The four colours go to skill areas, further areas reuse them with hatching, and job arcs are tints of ink.
- **Typefaces:** Commissioner for labels, ticks and the name; Newsreader for the reading panel.
- **Texture and imagery:** flat SVG with hairline year ticks every five years and direct labels on the arcs, no legend box. Study years are hatched. No three-dimensional effects, gradients or decorative figures.

## Layout and navigation

The chart is a radial graphic 640px across on the left, with a 360px reading panel on the right. Hovering an arc or dot focuses it; moving off returns the chart to rest after a short delay, and a click pins the focus. Arrow keys walk round the ring in date order. On a 390px phone the chart is 358px wide and stays pinned at the top, a tap focuses a slice, and the reading panel scrolls beneath it.

## Signature interaction

Focusing a job draws chords from its arc to every skill arc it used and to the projects done there, while unrelated marks fade to grey. Focus a skill instead and the chords run the other way, to every job that used it. The visitor sees how the parts connect, which a list cannot show.

## Motion

Shapes morph between states. Arcs change angle and thickness by interpolation over 500 milliseconds, so the focused slice visibly opens while the rest compress, and chords grow along their curves. Nothing spins or pulses at rest. The authored moment is the first draw: a single plain circle surrounds the name, splits into job arcs, and the two outer rings separate from it.

## Storytelling

The resume is encoded as marks on one chart.

| Resume part | Appears as |
| :--- | :--- |
| About | The centre at rest: name, one sentence and, in the panel, the person's account |
| Experience | Inner-ring arcs, one per job, sized by duration and labelled with role and years |
| Projects | Dots on the middle ring at their dates, joined by chords to their job |
| Skills | Outer-ring arcs per skill area, spanning the years in which they were used |
| Education | Hatched arcs at the start of the inner ring, before the first job |
| Contact | A small ring of link marks under the name, present in every state |

## Any person's content

All sizes come from the person's dates and tags; there are no ratings. With one job the inner ring is a single arc and the chart still reads. Many jobs, fifteen or more, get a minimum arc of six degrees so short ones stay selectable, and labels move outside on leader lines. Skill areas are capped at eight, the rest merged as "other". A missing section removes its ring and the others widen. No photo sits in the centre. A long name wraps to three lines and shrinks. Right-to-left scripts keep time clockwise but swap chart and panel; non-Latin labels use Noto Sans.

## Accessibility and fallback

With reduced motion states change instantly. Every arc and dot is a focusable button in date order, operable by keyboard with arrows and Enter. Screen readers get a text alternative that reads as a timeline: role, years, skills used. Colour is backed by hatching and direct labels. Hover has a tap equivalent at 390px, where targets are padded to 44px. Without scripts the name, sentence and a plain timeline table are shown.

## Not this

Control Panel is a dashboard of many small charts and counters in panels; this is one graphic and nothing else. Tree Rings also reads outward from a centre, but each ring is a year of growth and it is explored by zooming. Cockpit Gauges pretends to be instruments. Big opening numbers, skill percentages and charts that encode nothing are all forbidden.
