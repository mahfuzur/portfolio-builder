---
id: 080
slug: slide-deck
name: Slide Deck
family: screen
origin: new
layout: deck
navigation: arrows
motion: snap
storytelling: slides
complexity: 1
compute: light
---

# Slide Deck

## Direction

Someone has prepared a talk about themselves and left the slides up. A single 16:9 slide sits centred on a warm grey surround, with a cobalt band down its left edge, the slide number in one corner and the person's name small in the footer. Slide one is a title slide: the name, large, and one plain sentence under it. After that comes an agenda, then the story told the way good slides are, one idea each, never more than three points, a diagram where a diagram helps, and a thank-you with the contact links. Right arrow moves on, left arrow goes back. Underneath every slide is a strip of speaker notes, closed at first, where the person says in full what the slide only headlines.

## Visual identity

- **Palette:** surround `#d9d6cf`, slide `#fbfaf6`, ink `#1c1d21`, band cobalt `#2747d8`, highlighter yellow `#f2b632`, quiet grey `#6d6f78`.
- **Typefaces:** Archivo, in its wider widths, for headlines and points; Source Serif 4 for speaker notes.
- **Texture and imagery:** flat, with a 1px slide shadow. Diagrams are drawn in SVG from the person's dates and tags: a timeline, bars of time spent per skill area, numbered steps. No clip art, no layouts from any real slide program, no stock pictures.

## Layout and navigation

One slide is on screen at a time and the deck has a fixed order. Arrow keys, space and the page keys advance or go back; each press reveals the next point before moving to the next slide. The O key or the grid button opens an overview of every slide as thumbnails, moved through with arrows and entered with Enter. On a 390px phone slides reflow to a 4:5 portrait card, a swipe or the two large buttons under the card change slide, and the overview is two columns.

## Signature interaction

The speaker notes. Pressing N, or tapping the tab under the slide, pulls up a notes strip where the three points become a paragraph in the person's own voice. The slide stays above, so headline and telling are read together. Visitors in a hurry take the slides; curious ones read the notes.

## Motion

Slides cut. A new slide replaces the old in a single frame, then its band snaps in from the left in three hard steps and each point snaps into its slot on a press. No fades, no fly-ins. The authored moment is the title slide, where the band lands and the name locks into place one line at a time.

## Storytelling

One idea per slide, with the long version in the notes.

| Resume part | Appears as |
| :--- | :--- |
| About | Slides two and three: the agenda, then "Who I am" in three points |
| Experience | One slide per job: role, dates, up to three points, the story in the notes |
| Projects | One slide per project: the problem, what was done, and a drawn diagram |
| Skills | A chart slide: bars for time spent in each skill area, taken from job dates |
| Education | A single slide listing courses and qualifications as a short timeline |
| Contact | The closing thank-you slide with every link and a "start again" button |

## Any person's content

The deck is assembled from what exists: a missing section drops its slides and its agenda line. One job gives one slide; with many, the first ten get a slide each and older ones share a summary slide. A fourth point on any slide moves into the notes. If dates are absent the chart slide becomes a plain grouped list. No photo appears. A long name scales down to fit two lines on the title slide and long headlines wrap to three. Right-to-left scripts move the band to the right edge and reverse the arrow keys; non-Latin headlines use Noto Sans in bold.

## Accessibility and fallback

Reduced motion removes the stepped band and shows each slide complete. The deck runs by keyboard alone and lists its keys on first load. Every slide is a section with a heading, notes are in the reading order for screen readers whether open or not, and slide changes are announced as "slide 4 of 14". At 390px text is never smaller than 16px. Without scripts, and in print, all slides and notes stack down the page.

## Not this

Not Cover Story, which turns full-bleed magazine spreads with wipes; this is a plain working deck with builds and notes. Not Sixty Seconds, which plays itself against a countdown. Unlike Showreel nothing is cinematic or full-screen. It must never look like a particular slide program or a sales pitch full of big numbers.
