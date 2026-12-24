---
id: 158
slug: microfilm-reader
name: Microfilm Reader
family: place
origin: new
layout: onescreen
navigation: scrub
motion: scanline
storytelling: reels
complexity: 2
compute: light
---

# Microfilm Reader

## Direction

In the basement of a records office stands a reading machine: a grey steel hood, a slanted glass screen lit from behind, a crank on the right and a strip of film running through a gate underneath. Someone has left a reel threaded. The frame under the lens is a catalogue card typed with the person's name and one sentence describing them, sharp and slightly yellow. Wind the film and the image smears into grey bands, pages rushing past too fast to read, until the hand stops and the next page pulls itself into focus. A row of small cardboard boxes on the desk holds the other reels, each hand-labelled with a part of the person's life. It is quiet and a little clinical.

## Visual identity

- **Palette:** machine grey `#8b9094`, room dark `#1a1c1e`, screen glow `#e9ebd8`, film black `#0c0d0c`, typed ink `#2c2a24`, indicator amber `#f0a73a`.
- **Typefaces:** Old Standard TT for page headlines on the film, Cutive Mono for typed records and catalogue cards, Barlow Condensed for engraved machine labels.
- **Texture and imagery:** film frames are pale pages with a dark border, sprocket marks and a frame number. Dust specks and one vertical scratch sit on a layer above the page.

## Layout and navigation

One fixed screen: the reader in the centre, reel boxes at the left, a narrow film strip along the bottom showing the frames either side of the gate. The visitor scrubs, by dragging that strip sideways, by turning the crank, or by dragging on the screen itself. Clicking a box threads its reel at frame one. On a 390px phone the machine fills the width, the boxes become a row of labelled tabs above it, and the strip sits under the thumb at the bottom.

## Signature interaction

Stopping on a page. During a drag the screen shows only streaks and passing headlines; on release the film coasts to the nearest frame, overshoots by a hair, backs up and sharpens. Fast winding skims a whole reel in a second, and a slow pull steps frame by frame. The visitor searches as a researcher does, by speed and then by care.

## Motion

While film moves, horizontal bands roll down the glass and the lamp flickers at a low rate; text is blurred in the direction of travel. On stopping, the bands fade and focus resolves over 300ms. The authored moment is loading a new reel: the screen goes white, a leader with punched holes runs through, and the first frame drops in from above.

## Storytelling

Each resume part is a reel, and each item is one frame on it.

| Resume part | Appears as |
| :--- | :--- |
| About | reel A, opening on the catalogue card followed by a typed personal statement |
| Experience | reel B, one personnel record card per job with role, dates and duties |
| Projects | reel C, each frame a clipping with a headline and three short paragraphs |
| Skills | reel D, an index frame listing skills by group with cross-references to frames |
| Education | reel E, certificates and course records, one per frame, stamped with years |
| Contact | the last frame of every reel, a return-address slip with the person's links |

## Any person's content

A frame holds about ninety words; longer entries continue on the next frame under a "continued" line. One job makes a short reel B. Reels stop at twenty-four frames, and with many more items the final frame is an index of the rest that opens as a list. A reel box is not on the desk when its section is missing. No photo is needed. A long name wraps to three lines on the catalogue card. For right-to-left scripts the film runs the other way and the crank moves to the left, and non-Latin pages are set in Noto Serif without the mono face.

## Accessibility and fallback

With reduced motion there are no bands, blur or coasting: each frame replaces the last at once. The strip is a slider, so the keyboard steps frames with the arrow keys, Page Up and Page Down change reel, and focus rings are amber. Screen readers are given the current frame as text and told "frame 3 of 9, reel B". At 390px the frame text reflows to the screen width. If scripts fail, all frames print as headed sections.

## Not this

Not Editing Timeline, with its stacked tracks and preview monitor; this is one strip of still pages. Not Viewfinder, where a ring focuses a living scene, and not Morning Broadsheet, which lays a newspaper out whole. It must never keep text blurred once stopped.
