---
id: 179
slug: clay-stop-motion
name: Clay Stop-Motion
family: craft
origin: new
layout: scenes
navigation: hold
motion: stepped
storytelling: figures
complexity: 3
compute: medium
---

# Clay Stop-Motion

## Direction

Six small tabletop sets, each filling the screen, each built from modelling clay with the animator's thumbprints still showing. A rounded clay figure with dot eyes lives in all of them. In the opening set it stands on a lumpy green floor holding up a clay sign with the person's name pressed into it, and a paper card on a cocktail stick carries one sentence about them. Nothing moves while the visitor does nothing, because stop-motion needs a hand. Press and hold anywhere and the film runs: the figure walks, lifts, builds and points in jerky steps for as long as the press lasts, and letting go freezes it mid-gesture. Held to the end of a set, everything is squashed into a ball and reshaped as the next.

## Visual identity

- **Palette:** backdrop card `#f2d9b8`, clay blue `#3f7cac`, clay red `#d9534a`, clay yellow `#f2c14e`, clay green `#6aa66a`, text `#2b2320`.
- **Typefaces:** Fredoka for names and titles pressed into clay, Atkinson Hyperlegible for the paper cards.
- **Texture and imagery:** shapes are SVG blobs with a displacement filter for lumps, an oval dent pattern for thumbprints and a soft top light. Edges wobble a little between frames. Text is never clay: it sits on flat paper cards stuck into the set.

## Layout and navigation

Full-screen sets follow one another in a fixed order, with the figure on the left third and paper cards on the right. Holding the pointer, a finger or the space bar plays the current set forward; releasing pauses. A strip of six clay dots at the bottom shows progress and each dot jumps to its set. On a 390px phone the set takes the top half, the cards stack beneath it, and the hold area is the whole set.

## Signature interaction

Pressing on the figure itself squashes it flat under the finger, and it pops back over three frames. Pressing anywhere else is the animator's hand that makes time pass. The visitor learns that the story only moves while they are touching it, and can stop on any frame to read.

## Motion

Everything runs at eight frames a second, each pose held for two frames, with no easing and no blending between poses. Clay edges shift slightly on every frame while playing and sit dead still when paused. The authored moment is the change of set: the whole scene is rolled into one striped ball in five frames and pulled out into the next.

## Storytelling

The figure acts out each section while cards say it in words.

| Resume part | Appears as |
| :--- | :--- |
| About | The figure waves and plants the name sign; a card gives a short paragraph |
| Experience | A staircase the figure climbs, one clay step per job with a card beside it |
| Projects | A shelf the figure fills with small sculpted objects, one per project |
| Skills | A rack of clay tools the figure picks up in turn, each tagged with a group |
| Education | The figure reads a thick clay book; the card lists places and years |
| Contact | A postbox the figure posts a letter into; the card holds the links |

## Any person's content

No photo is asked for; the figure is the same for everyone and has no features beyond two dots. One job gives one step. A staircase holds six steps, so many jobs make a second flight in a set of its own, and past twelve the oldest share a landing card. The shelf takes eight objects. An empty section has no set and no dot. A long name widens the sign, wraps to two lines, then becomes a banner across the back wall. Long paragraphs scroll inside their card. For right-to-left scripts the figure enters from the right and climbs leftward; non-Latin names are pressed using a system face with the same dent shading.

## Accessibility and fallback

All card text is in the page as headings and paragraphs, so screen readers skip the acting and read the content. Keyboard users hold Space to play or press the arrow keys to jump a set at a time. With reduced motion nothing animates: each set shows its final pose with every card visible. At 390px the dots are 44px targets. A "show all" button ends the need to hold for anyone who cannot keep a press down.

## Not this

Not Shadow Puppets, where flat silhouettes are dragged about a single lit screen. Not Soft Touch, which also uses a held press but on pillowed controls, with no figures and no story in frames. Not Brick Build, whose models assemble from hard studded parts. What it cannot become is fluid cartoon animation, and the figure never gets a recognisable face.
