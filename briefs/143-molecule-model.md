---
id: 143
slug: molecule-model
name: Molecule Model
family: science
origin: draft
layout: scene3d
navigation: dragobj
motion: spin
storytelling: bonds
complexity: 3
compute: medium
---

# Molecule Model

## Direction

Chemistry classrooms have kits of coloured balls and grey sticks for building molecules that can be picked up and turned over. One such model stands in the middle of a pale, evenly lit bench, in true three dimensions, and the visitor can take hold of it. It belongs to a single job. Every ball is a skill that job called for, coloured by family, and every stick between two balls is a project that needed both of them. A white card lying flat on the bench carries the person's name and one sentence about them. Behind, on a low shelf, smaller models wait in a row, one for each other job, and any of them can be brought forward. The kit's lid, propped at the side, explains the colours.

## Visual identity

- **Palette:** bench and backdrop `#f2f0ea`, text and the dark ball family `#20242b`, orange-red family `#e4572e`, blue family `#2e86ab`, yellow family `#f3c13a`, sticks and shadow `#8d939c`.
- **Typefaces:** Urbanist for labels, the name card and the panel. Sometype Mono for the short caption under each model.
- **Texture and imagery:** matte spheres with a soft highlight, cylinders for sticks, one soft shadow on the bench. Two or three parallel sticks where several projects joined the same pair of skills. No element letters or hazard symbols.

## Layout and navigation

The scene is a bench viewed from slightly above, with the active model at centre, the shelf behind and a text panel down the right side. Dragging the model turns it freely; dragging a single ball pulls it a little way out. Clicking a shelf model swaps it to the front. The panel shows the text for whatever was last touched. On a 390px phone the scene takes the top half, one finger turns the model, the shelf becomes a row of dots and the panel fills the lower half.

## Signature interaction

Pulling one ball. Its sticks stretch, and while stretched each shows the name of the project it stands for. Let go and it springs home. The same skill lights in every model on the shelf, so the visitor sees what the person carried from job to job.

## Motion

The model turns very slowly by itself, about one revolution a minute, until it is touched. After a drag it keeps the spin it was given and loses it over two seconds. The authored moment is on load: the first model makes one complete turn and comes to rest with its broadest side toward the visitor.

## Storytelling

A job is a molecule, a skill is an atom, and a project is whatever holds two atoms together.

| Resume part | Appears as |
| :--- | :--- |
| About | the name card on the bench, which turns over to show the person's own paragraph |
| Experience | the models, one per job, the current one at the front and the others on the shelf |
| Projects | the sticks, each named when stretched and described in the panel |
| Skills | the balls, sized by years of use and coloured by one of four families |
| Education | a small two or three ball model at the start of the shelf, one ball per qualification |
| Contact | the kit lid, which holds the colour key and the person's links |

## Any person's content

A model has two to fourteen balls. If a job lists many more skills, the others are named in the panel. A job with no skills given is one grey ball bearing the role, and no sticks are made up. With no projects the sticks are plain and unnamed, standing for the job alone. One job leaves the shelf empty and it is not drawn; fifteen fill it five at a time with a pager. A missing education section omits the small model. The card on the bench has a name and no photo; a long one wraps, and labels over eighteen characters shorten on the model. In right-to-left scripts the panel moves to the left and the shelf is ordered from the right.

## Accessibility and fallback

The panel carries a full outline, each job with its skills and projects, and that is what screen readers get. From the keyboard, arrows turn the model fifteen degrees at a time, Tab visits balls then sticks, and the bracket keys change model. Reduced motion removes the idle spin and the carry after a drag. At 390px the dots are 44px targets. If the 3D context fails, a flat drawing of each model stands above the outline.

## Not this

Not Node Graph, a flat network on springs that links everything at once: these are rigid models, one per job, handled as objects. Not Turning Object, a single abstract form whose faces are sections, and not Brick Build, where bricks assemble into models. It must never play at chemistry with fake formulas.
