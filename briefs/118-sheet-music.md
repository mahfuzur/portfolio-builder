---
id: 118
slug: sheet-music
name: Sheet Music
family: stage
origin: new
layout: strip
navigation: play
motion: inkdraw
storytelling: movements
complexity: 3
compute: medium
---

# Sheet Music

## Direction

Cream manuscript paper, printed staves, and a score that runs from left to right in one long strip, its systems joined end to end where a book would stack them on pages. At the head, where a score names its piece, stands the person's name in an engraver's titling face, with one sentence about them as the dedication beneath. The first bar is already inked: a clef, a key signature, a tempo mark. Everything after it is empty stave. Press play and a thin cursor travels along the strip. Notes are written just ahead of it with a pen, heads, stems, beams and slurs in turn, and under them, where a song would carry its lyric, run the words of the career. Each period of life is a movement with its own tempo.

## Visual identity

- **Palette:** paper `#f7f1e1`, ink `#1c1a17`, stave grey `#8d877a`, rehearsal red `#a8322a`, pencil blue-grey `#5b6c80`, cursor amber `#d99a2b`.
- **Typefaces:** Cinzel for the title and movement headings, EB Garamond, often italic, for underlay and tempo marks, and Bravura for the music symbols.
- **Texture and imagery:** faint foxing on the paper. Strokes pool slightly where the pen stops. Pencilled bar numbers sit in blue-grey above the stave. There are no pictures of instruments.

## Layout and navigation

A horizontal strip showing about eight bars at once. The upper stave carries jobs and the lower carries projects and study in counterpoint. A programme note panel pinned under the strip holds the full text for the phrase being played. The transport has play and pause, previous and next movement, and a sound switch; clicking any bar moves the cursor there. On a 390px phone four bars fit across, the lower stave shrinks to cue-size notes, and the note panel takes the bottom 40 percent.

## Signature interaction

The tune is made from the text. Each word becomes a small group of notes, its letters choosing pitches from a five-note scale and its length setting the rhythm, so every person's score is different and the same words always give the same melody. An entry the person marks as important is written loud with an accent. A break between jobs is a bar of rest under a pause sign.

## Motion

The pen draws at a constant speed: a notehead blots, its stem rises, beams are ruled, a slur tapers over the phrase. Played notes stay on the page. The cursor moves at the movement's tempo. The authored moment is the first stroke on load, a treble clef drawn in one unbroken line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The title and dedication, and a four-bar introduction whose underlay is the paragraph |
| Experience | Numbered movements, one for each job, headed with the role and a tempo mark |
| Projects | Phrases on the lower stave beneath their job, flagged with boxed rehearsal letters |
| Skills | The list of instruments set before the first bar, one line for each group |
| Education | An opening movement marked as a prelude, before the first job |
| Contact | The composer's note after the final double bar: place, date and the links |

## Any person's content

One job makes a single movement of sixteen bars after the introduction. With many, a movement is held to twelve bars, and once the strip passes 160 bars the earliest shrink to four bars with a title only. With no projects the lower stave is removed and the score is a single line. A missing section has no movement. No photo is involved. A long name takes two lines above the stave and the left margin widens. Underlay is cut to three words a bar, while the note panel carries each paragraph whole. Music reads left to right everywhere, so the staves never mirror, but titles, underlay and notes follow the person's own script and direction, right-to-left included, and pitches come from code points so any script sings.

## Accessibility and fallback

The score is hidden from screen readers, who get the programme notes as headed movements and may switch on a live reading of the current phrase. Keyboard users have Space to play, arrows for a bar, Page keys for a movement and M for sound, which never starts unasked. With reduced motion the score is fully inked from the start and the cursor steps bar by bar. At 390px transport keys are 48px. Without scripts the first system is a still above all the notes.

## Not this

Not Music Box, where a crank pulls a punched strip past a comb. Not Handscroll, an ink landscape that is dragged open. It must never quote a real composer's melody, and the notation must always be valid music, never squiggles used as wallpaper.
