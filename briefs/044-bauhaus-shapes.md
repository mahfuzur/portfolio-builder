---
id: 044
slug: bauhaus-shapes
name: Bauhaus Shapes
family: movement
origin: draft
layout: poster
navigation: dragobj
motion: spin
storytelling: shapes
complexity: 2
compute: light
---

# Bauhaus Shapes

## Direction

Three shapes do most of the talking: a red square, a blue circle and a yellow triangle, set with a few black bars on a cream sheet like a poster for a school exhibition in the 1920s. The composition is deliberately off balance. Along the bottom a black bar carries the person's name in lower-case geometric letters, and beside it one human sentence. Each shape is a section of the resume, and its words are printed on it at an angle, so they cannot be read where the shape lies. The visitor picks a shape up, moves it where they like, and turns it. When the lettering comes level the shape clicks into place and its text is set out beside it.

## Visual identity

- **Palette:** sheet cream `#f0e9d8`, red `#d62828`, blue `#1d4e9e`, yellow `#f2b705`, black `#141414`, warm grey `#b9b4a6`.
- **Typefaces:** Jost at 400 and 700, mostly lower case, for everything. Noto Sans covers other scripts.
- **Texture and imagery:** flat colour with a faint paper grain and very slight misregistration at shape edges, as in a lithographed poster. Where shapes overlap, the overlap takes a third colour by multiplication. Thin black lines and one dotted arc tie the composition together.

## Layout and navigation

One poster, composed for the viewport, with no scrolling on a wide screen. Drag a shape by its middle to move it; drag its edge, turn the scroll wheel over it, or press R to rotate it. A short tick on each shape marks its baseline. When that baseline is level, a text panel in a flush-left column opens next to it. A "compose" control returns everything to the original poster. On a 390px phone the poster is recomposed taller than the screen and scrolls; a tap turns a shape one step, and a long press picks it up to move.

## Signature interaction

Turning the square. Its four sides each carry a job title along the edge. Turn it a quarter and the next job comes to the top and its account replaces the last in the panel. The visitor reads a career by rotating it, and discovers that the number of sides is the number of things: five jobs make a pentagon, six a hexagon.

## Motion

A flicked shape keeps turning with its own inertia, slows, and locks to the nearest 15 degrees with a small tick. Heavier-looking shapes turn more slowly. The authored moment is on load, when all the shapes make one turn together, each at its own speed, and stop in the poster composition.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The blue circle: a mark on its rim shows which way is up, and turned level it gives a short account |
| Experience | The red square or polygon: one job per side, read by turning the next side to the top |
| Projects | Yellow triangles: three projects to a triangle, one on each side |
| Skills | The black bars: each bar is a skill group whose list appears when the bar lies horizontal |
| Education | The grey half-circle: its straight edge carries the place and year of study |
| Contact | A small red ring at the lower right, turned like a dial to point at each link in turn |

## Any person's content

The polygon gains a side per job up to eight; a person with many jobs, ten or fifteen, has the seven most recent on seven sides and an eighth marked "earlier" that opens a list. One job makes a square with a single lettered side. Projects beyond three add smaller triangles. Any missing section removes its shape, and the poster is recomposed from balanced arrangements for three to seven shapes. A long name runs along the bar at a smaller size. Panel text is capped at 90 words. No photo is used. Right-to-left scripts mirror the poster and the direction of turning.

## Accessibility and fallback

Every shape is a button with a section name, and its text panel is in the page whatever the angle, so screen readers never depend on rotation. Keyboard: Tab to a shape, Enter turns it one step, arrow keys move it, Escape recomposes. Reduced motion: shapes change angle at once with no spin. On a 390px phone shapes are at least 140px across and tapping cycles sides. Without scripts the poster is static and the sections follow as plain text below it.

## Not this

Not De Stijl Cells, a grid of rectangles and black lines whose cells expand; these are loose shapes that are moved and turned. Not Constructivist Poster, which is scrolled and argues in slogans on diagonals. Not Mid-Century, whose soft organic shapes drift without being handled. It must never use friendly blobs, gradients or drop shadows.
