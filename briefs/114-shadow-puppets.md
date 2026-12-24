---
id: 114
slug: shadow-puppets
name: Shadow Puppets
family: stage
origin: new
layout: onescreen
navigation: dragobj
motion: morph
storytelling: tableaux
complexity: 3
compute: medium
---

# Shadow Puppets

## Direction

A sheet of oiled paper stretched in a wooden frame and lit from behind by one lamp, so that it glows unevenly: brightest in the middle, amber toward the corners. Against it stand black cut-out silhouettes on thin rods, each jointed at a pin: a figure, a house, a tree, a boat, a bird. Along the bottom of the frame runs a strip of dark card with lettering pierced through it and the lamp shining out of the holes. The large letters are the person's name; a smaller line beneath is a sentence about them. The visitor is the puppeteer. Drag a puppet by its rod and its shadow sharpens as it nears the paper and softens as it is drawn away. Certain arrangements are tableaux: stand the figure beside the house and an episode begins.

## Visual identity

- **Palette:** screen glow `#f6c56b`, glow centre `#ffe9b0`, shadow `#1a1209`, frame wood `#5a3a22`, edge amber `#c7772a`, caption card `#2b1d10`.
- **Typefaces:** Stardos Stencil for the pierced name, and Gentium Book Plus for captions.
- **Texture and imagery:** paper fibre and one visible seam on the screen. Silhouettes carry pierced decoration, rows of dots and slits that let light through. The figures are plain modern outlines made for this template and belong to no one tradition.

## Layout and navigation

One view, no scrolling. Unused puppets rest in the wings at the left and right edges. Scene cards along the top list the tableaux, and a caption card sits above the name strip. Faint dotted outlines on the paper mark where puppets go for the current scene. On a 390px phone the frame is upright, a tableau uses three puppets at most, rods have a 48px grip, and a "set the scene" button places everything.

## Signature interaction

Making a tableau. When each puppet is within 40px of its mark, the lamp flares slightly, the silhouettes change into the shapes of that episode, and the caption card tells it. Pulling a puppet away ends the scene. Dragging it up or down moves it nearer the lamp or the paper. The visitor stages the person's life one scene at a time.

## Motion

Silhouettes are outlines with matching point counts, so one shape flows into another over 700 milliseconds: the figure sits, stands or raises an arm, and the house stretches into a school, a ward or a workshop. The authored moment comes at load: the lamp is lit, the paper goes from dark to glowing, and the figure walks in from the left wing and bows.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The first tableau, the figure alone at the centre, with the paragraph on the caption card |
| Experience | A tableau for each job: the figure and a building that reshapes to one of eight kinds of place |
| Projects | Object puppets the figure holds up, a bridge, a book, a loaf, a machine, one for each project |
| Skills | The figure under a tree whose leaves are pierced words, with a branch for each group |
| Education | A small figure before a tall doorway, the caption listing qualifications |
| Contact | The last tableau, a bird carrying a letter, with the links on the caption card |

## Any person's content

There are ten scene cards at most. With many jobs, the earlier ones share an "early years" tableau whose caption pages through them. One job means three scenes: about, the job, contact. A missing section has no card. No photo is needed; the figure has no features, the person picks one of four outlines, or a lantern stands in for them. A long name shrinks its pierced letters to 20px, then takes a second row. Captions page every 45 words. Scripts beyond Latin are set as glowing text on the dark card and not pierced. In right-to-left scripts the figure enters from the right and the scene cards run the other way.

## Accessibility and fallback

Assembly is never a barrier: the "set the scene" button and the scene cards each place every puppet. By keyboard, Tab selects a puppet, arrows move it 16px, Enter drops it on its mark and N goes to the next tableau. Screen readers get the cards as a list of buttons, a sentence describing each tableau, and captions in a live region. With reduced motion shapes swap without flowing. At 390px grips are 48px. Without scripts the first tableau is a still and all captions follow as a list.

## Not this

Not Theatre Stage, which is watched from a seat while a spotlight does the choosing. Not Paper Diorama, layers of cut paper viewed in depth and tilted. It must never caricature the characters of any culture's puppet theatre.
