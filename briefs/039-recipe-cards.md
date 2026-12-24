---
id: 039
slug: recipe-cards
name: Recipe Cards
family: paper
origin: new
layout: pile
navigation: open
motion: bounce
storytelling: recipes
complexity: 2
compute: light
---

# Recipe Cards

## Direction

An enamel tin sits on a kitchen table with its lid tipped back. Stuck inside the lid is a label in neat handwriting that begins From the kitchen of, followed by the person's name and one human sentence. The tin is packed with index cards standing on edge, divided by tabbed cards, only their top edges showing. Every piece of work is written up as a recipe. Who it serves and how long it takes are at the top; ingredients run down the left, the skills, tools and people it needed; the method is a few numbered steps of what was done; and the note at the bottom, underlined, says how it turned out. Click a card and it hops up out of the tin to be read.

## Visual identity

- **Palette:** table linen `#f1e4cf`, tin enamel teal `#3f8f8a`, card `#fffaf0`, header rule red `#d6453d`, ruled line blue `#9dbbd6`, ink `#2c2a33`.
- **Typefaces:** Indie Flower for everything handwritten; Josefin Slab for the printed words on the cards (Recipe, Serves, Time).
- **Texture and imagery:** cards have one red rule under the title and pale blue lines below. Each carries marks of use made from gradients: a ring from a cup, a translucent grease spot, a softened corner. The tin is flat teal with a white rim and one chip.

## Layout and navigation

The tin is centred and about 520px wide; the cards in it are a pile seen from slightly above, so each title peeks over the one in front. Six dividers split the pile: Basics, Slow Cooks, Quick Bakes, Pantry, Learnt From, Pass It On. Click a title, and that card rises out of the tin and settles in front of it at reading size. On a 390px phone the tin sits in the lower third with the dividers as a scrollable row, and the opened card fills the space above.

## Signature interaction

Tapping an ingredient. On an open card every ingredient is a link. Tap "patience with spreadsheets" or "a team of four" and every other card in the tin that lists it hops up a finger's width, showing its title. The visitor sees at once which skills run through many pieces of work and which were used once.

## Motion

A chosen card springs up out of the tin, overshoots its resting place by about 12px, drops back and settles in 400ms, while the cards behind rock forward to fill the gap. The authored moment is on load, when the first card behind Basics hops up by itself and tilts toward the reader.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The lid label, and the Basics divider: two cards on how the person works and what they like |
| Experience | Slow Cooks: one recipe per job, ingredients are what the role needed, the method what they did |
| Projects | Quick Bakes: each project a recipe with serves, time, ingredients, method and an underlined result |
| Skills | Pantry: a card per skill group written as a shopping list, each item linked to recipes that use it |
| Education | Learnt From: cards headed with the place and year, noting what was taken away from it |
| Contact | Pass It On: a blank card with the person's links written where the recipe would go |

## Any person's content

When a divider holds many cards, more than ten, their titles overlap more tightly and a count is written on the divider. A card shows six ingredients and five method steps; longer recipes continue on the back. Long titles wrap to a second line above the red rule. With no projects the Quick Bakes divider is left out, and any other empty section loses its divider the same way. No photo is ever used. Right-to-left scripts put ingredients on the right and step the tabs the other way; non-Latin scripts are set in Noto Sans with a slight slant.

## Accessibility and fallback

The tin is a list of buttons grouped under six headings; opening one reveals an article with Serves, Time, Ingredients, Method and Result as labelled parts, which is how screen readers hear it. Keyboard: arrows move along titles, Enter opens, Escape drops the card back. Reduced motion: cards appear in front of the tin without springing. On a 390px phone handwriting is 18px and targets 44px. Without scripts every recipe is printed under its divider heading.

## Not this

Not Card Catalogue, a typed cabinet of many drawers with formal cross-references; this is one warm handwritten tin. Not House Menu, which lists dishes to choose from, while this says how each was made. It must never put real cooking, food photographs or star ratings on a card.
