---
id: 035
slug: origami
name: Origami
family: paper
origin: new
layout: scenes
navigation: unfold
motion: fold
storytelling: folds
complexity: 3
compute: medium
---

# Origami

## Direction

There is one square of paper on a pale grey ground, and it is the only object in the site. On arrival it lies flat, white side up, with the person's name and one human sentence printed in the middle and a faint pattern of dashed crease lines around them. Then it folds itself and becomes a crane. Every section after that arrives as a different folded model, alone on its own screen: a boat, a box, a house, a paper chooser, an envelope. The visitor does the opposite of folding. A click opens the model one crease at a time until the sheet is flat again, and the section's text is found printed inside the shapes that the creases have left behind.

## Visual identity

- **Palette:** ground `#e9e7e2`, paper white `#fbfaf6`, indigo `#2e4a7d`, vermilion `#d9452b`, moss `#6d8f4e`, crease and text ink `#33312e`.
- **Typefaces:** Shippori Mincho for the name and model titles; Klee One for text printed on the sheet.
- **Texture and imagery:** the paper is coloured on one face and white on the other, a different colour for each model. Flaps are flat polygons, slightly darker on the underside, with a soft contact shadow. Valley creases are dashed and mountain creases dash-dot, as in folding diagrams.

## Layout and navigation

Full-screen scenes follow one another down the page, one model per scene, with its title below. The act in every scene is to unfold: click the model, press Space, or drag a flap outward, and it opens one step; five to seven steps make it flat. Scrolling on reaches the next scene, and the flat sheet folds into the next model on the way. On a 390px phone the sheet is 358px square and a tap unfolds a step.

## Signature interaction

Reading the crease pattern. When a model lies flat, its creases divide the square into triangles, bands and squares, and the text is set inside those regions: jobs in the parallel bands a boat leaves, projects in the nine cells a box leaves. The pattern is a map of how the thing was made. The visitor can run it backwards and watch the page they have just read turn into a boat again.

## Motion

Each step is one flap rotating about its crease, drawn in two dimensions by narrowing the polygon to a line and widening it again with its other face showing, 350ms a step. The authored moment is the first: the name sheet folding into the crane unasked, eleven steps in four seconds.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The crane: unfolded, a short account sits in the central diamond of its crease pattern |
| Experience | The boat: unfolded, each job takes one horizontal band between creases, newest at the top |
| Projects | The box: unfolded into a three-by-three field of squares with one project in each |
| Skills | The paper chooser, the four-pointed finger game: each flap lifts to show one group of skills |
| Education | The house: unfolded, the roof triangle holds the place of study and the walls hold the detail |
| Contact | The envelope: opened flat, its inner face carries the links |

## Any person's content

The boat's bands hold six jobs; a person with many jobs, fifteen for instance, gets a second and third boat in a row, a small fleet. The box holds nine projects, and a second box follows for more. Empty sections remove their model and the sequence closes up: no projects, no box. No photo is used anywhere; the only image is paper. A long name is set smaller and may take two lines. Long text shrinks to a 15px floor and then continues on the reverse of the sheet. Right-to-left scripts are set right-aligned inside each region and the folding sequences are mirrored; scripts the two faces lack fall back to Noto Sans.

## Accessibility and fallback

Each scene is a section whose heading is the model's title, with an Unfold button that states how many steps remain; screen readers can skip the steps and read the text directly. Keyboard: Space unfolds, Shift and Space refolds, Page Down goes to the next model. Reduced motion: the model and the flat sheet swap with no steps between. A 390px phone gets 16px text and 44px controls. Without scripts every sheet is shown flat with its text.

## Not this

Not Flip Card, a single business card that flips and opens on one screen; this is a run of scenes, each a different model made from the same sheet. Not Paper Diorama, cut layers in a lit box that are looked into and never folded. It must never use ready-made three-dimensional models or photographs of folded paper.
