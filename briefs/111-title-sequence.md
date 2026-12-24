---
id: 111
slug: title-sequence
name: Title Sequence
family: stage
origin: new
layout: film
navigation: scroll
motion: morph
storytelling: credits
complexity: 3
compute: medium
---

# Title Sequence

## Direction

A widescreen frame between black bars holds a run of flat graphic title cards in the mid-century manner: cut-paper shapes, three or four colours, and lettering that takes part in the picture. The first card is nearly empty. One off-centre bar slides in and the person's name sets itself along it in tall uneven capitals; beneath, where a film would say who stars, sits one sentence about them. Scrolling advances the sequence instead of moving a page. Between cards the shapes neither cut nor fade. The bar thickens into a doorway, the doorway splits into a row of columns, the columns shear into a staircase, and each arrangement carries the next credit. The person is credited for their own life: starring as, also made, based on, with thanks to.

## Visual identity

- **Palette:** card orange `#e4572e`, black `#141414`, bone `#f2e8cf`, mustard `#e9b44c`, deep blue `#1f3a5f`.
- **Typefaces:** Londrina Solid for names and roles, chosen for its scissor-cut irregularity, and Jost in lower case for the small lines under them.
- **Texture and imagery:** seven paper shapes, the same seven throughout, with edges jittered by a pixel or two as if cut by hand. Paper grain, flat ink, slight misregister where shapes overlap. No gradients and no figures.

## Layout and navigation

The frame is 2.39 to 1, centred and fixed while the page scrolls behind it; each card owns one screen-height of scroll. The lower bar holds a row of ticks, one for each card, and the upper bar holds the current section's name. On a 390px phone the frame becomes a 4:5 upright card with bars of 24px, the shapes recompose vertically, and a swipe does the scrolling.

## Signature interaction

The scroll scrubs the change between cards, so the visitor can stop halfway, hold a doorway that is partly a staircase, and run it backwards. Because the pieces of paper are never swapped, only moved, the whole sequence is one object seen in many arrangements. What the visitor takes from it is a list of roles, each given the weight of a film credit.

## Motion

Shapes interpolate point by point from one arrangement to the next, and the lettering rides on them, narrowing as a shape narrows. The speed is the visitor's own. The authored moment is the last change: every shape gathers into a single disc that comes to rest as the full stop after the closing line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The opening card with name and sentence, then a "story so far" card holding a short paragraph |
| Experience | "Starring as" cards, one for each job: the role large, employer and years beneath |
| Projects | "Also made" cards, each a project title with a one-line premise |
| Skills | A crowded crew card, the groups set as departments with their skills as names |
| Education | A "based on" card, naming the qualification and where it was earned |
| Contact | The end card: "directed by" the person, with links listed as distributors |

## Any person's content

One job gives one "starring as" card. The first six jobs get a card each; with many more, the remainder share a rolling credits card that the scroll moves through. Since every arrangement uses the same seven shapes, any card can be dropped: a missing section, or no projects, just means its neighbours change into each other directly. No photo is ever shown. A long name is condensed to three quarters of its width, then broken over two bars. A card carries forty words and long text moves to the roll. For right-to-left scripts bars enter from the right and text aligns right. Scripts without capitals or a condensed style use weight for emphasis instead.

## Accessibility and fallback

All lettering is real text laid over the drawing, and each card is a section that screen readers meet in order; the ticks are navigation links. With reduced motion cards appear complete and the scroll steps from one to the next with no change of shape between. The keyboard arrows, Page keys and Space step a card at a time. The 390px phone layout keeps text at 16px or more. Without scripts the cards stack as still frames.

## Not this

Not Kinetic Type, where a single headline stretches with scroll speed and there are no shapes at all. Not Showreel, which wipes between full-screen project showcases. Unlike Sixty Seconds nothing is timed or plays by itself. It must never reproduce a known title designer's sequence, and never start with sound.
