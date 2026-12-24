---
id: 172
slug: kintsugi
name: Kintsugi
family: craft
origin: new
layout: onescreen
navigation: assemble
motion: glow
storytelling: fragments
complexity: 3
compute: medium
---

# Kintsugi

## Direction

There is a craft of mending broken pottery with lacquer and powdered gold, so that the repair is shown off instead of hidden. On a dark linen cloth, seen from directly above, lies such a bowl in pieces. Its round foot is already in place at the centre, stamped with the person's name, and a paper slip beside it holds one sentence about them. Around it are the shards, pale green-grey with a brushed blue band. Each shard is a period of the person's working life. The visitor slides them back where they belong, and every time two edges meet, the crack between them fills with gold and shines. A seam marks a change: a move, a new field, a pause, a return. None of it is treated as damage.

## Visual identity

- **Palette:** cloth dark `#1c1917`, glaze celadon `#a8bfae`, brushed band blue `#3a5972`, seam gold `#d3a336`, gold light `#f5dc8f`, text ivory `#f1ecdf`.
- **Typefaces:** Shippori Mincho for the name, slips and seam notes, M PLUS 1p for small labels and controls.
- **Texture and imagery:** the bowl is a circle divided by irregular crack lines into shards, each with a thin pale edge where the clay shows. Glaze has a fine crackle. Gold seams are slightly raised strokes of uneven width.

## Layout and navigation

One screen, no scrolling. The bowl's outline sits in the middle, loose shards rest around it, and a text slip opens at the right for whichever shard or seam is chosen. The visitor assembles: drag a shard near its place and it turns to the right angle and seats itself. A "mend all" control completes the bowl for those who only want to read. On a 390px phone the bowl fills the width, loose shards wait in a tray along the bottom, and tapping one sends it home.

## Signature interaction

Reading a seam. Once two neighbouring shards are both in, the gold line between them can be chosen, and its slip says what changed between those two periods, with the year. The joins, not the pieces, become the interesting part.

## Motion

Gold is the only thing that moves once a shard has slid home. It runs along a new seam from the centre outward over 600ms, flares to its lighter tone and settles to a steady low glow. The authored moment is the last shard: every seam brightens in turn round the bowl, then the whole web of gold holds at full light for a breath.

## Storytelling

Pieces are periods of time; the gold between them is the change.

| Resume part | Appears as |
| :--- | :--- |
| About | the foot of the bowl at the centre, already placed, with the name and a note |
| Experience | the large shards, one per job, running clockwise from oldest to newest |
| Projects | small chips that fit into the edge of the job they were part of |
| Skills | the brushed blue band, completed as shards join, with skills listed along it |
| Education | the first shards beside the foot, one for each course or training period |
| Contact | the maker's seal on the cloth beside the bowl, which opens the person's links |

## Any person's content

A seam's slip uses the person's own line about that change when they give one; otherwise it states only the two titles and the year, and invents no reasons. One job gives a bowl of two pieces, foot and body, joined by a single ring of gold. With many periods the bowl holds sixteen large shards, and older ones merge into one named "early years" that lists them. An empty or missing section has no shards. No photo is needed. A long name wraps round the foot stamp in two lines, and long slips scroll. Right-to-left scripts order shards anticlockwise with the slip on the left, and non-Latin text uses the matching Noto face.

## Accessibility and fallback

With reduced motion the gold appears at full, steady brightness and shards cut to their places. Shards are buttons in date order, so the keyboard places each one with Enter and reaches seams with Tab. Screen readers hear periods and changes as one ordered list. At 390px tray shards are 56px and nothing needs dragging. Without scripts the bowl is drawn whole above the list.

## Not this

Not Jigsaw, where interlocking pieces click together to reveal a picture; here the joins themselves are the content. Not Fossil Dig, which brushes sediment off buried finds, and not Tree Rings, a trunk read year by year. It must never call a seam a failure.
