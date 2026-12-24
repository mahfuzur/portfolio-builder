---
id: 050
slug: neo-brutalist
name: Neo-Brutalist
family: movement
origin: draft
layout: pile
navigation: dragobj
motion: bounce
storytelling: blocks
complexity: 2
compute: medium
---

# Neo-Brutalist

## Direction

A heap of chunky cards sits in the middle of an off-white screen, in colours that argue with each other: acid yellow, hot pink, hard blue, mint. Every card has a thick black outline and a solid black shadow pushed down and to the right, with no blur at all. The yellow card on top holds the person's name in very wide, very bold capitals, one human sentence under it in a plain grotesque, and a starburst sticker that says hello. Grab the top card and throw it. It hits the edge of the window, squashes, bounces back and lies where it stops. The next card is now on top.

## Visual identity

- **Palette:** ground `#fdf6e3`, black for outlines, shadows and text `#111111`, yellow `#ffd60a`, pink `#ff5fa2`, blue `#3a86ff`, mint `#5ef2b0`.
- **Typefaces:** Lexend Mega at 800 for names and block titles; Space Grotesk for text; Space Mono for dates and tags.
- **Texture and imagery:** flat fills only. Outlines are 4px, shadows are an 8px offset of solid black, corners are square or a tight 6px. Stickers (a starburst, a pill, an arrow, a wonky circle) are rotated a few degrees and overlap card edges.

## Layout and navigation

The blocks form one loose pile in the centre, each about 460px wide and rotated up to 6 degrees, with a tab at the top naming it. The visitor drags them: pull a block off the pile and drop it anywhere, or fling it. Blocks left around the screen stay readable, and double-clicking one brings it to the middle and enlarges it. A "stack" button gathers everything back. On a 390px phone the pile fills the width and the page itself does not scroll; a swipe flings the top block away, and a "list" button lays every block out in one plain column.

## Signature interaction

The lift and the throw. Press on a block and its shadow jumps from 8px to 18px: it has been picked up. Let go with some speed and it flies, hits the window edge, flattens against it for a frame and rebounds. At the bottom of the pile is the black contact block, so anyone who clears the heap finds the way to get in touch.

## Motion

Thrown blocks keep their speed, lose a third of it at each wall, squash by 8% on impact and spring back past their true shape before settling. The authored moment is on load: the blocks drop from above one by one and the yellow one lands last, rocking the heap.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The yellow block on top: name, sentence, and a second paragraph behind a fat "more" button |
| Experience | Pink blocks, one per job, with years on the tab and three lines marked by square bullets |
| Projects | Blue blocks with a one-line result and an outlined "open" button that enlarges the block |
| Skills | A mint block filled with outlined pill tags in rows, grouped under bold one-word headings |
| Education | A ground-coloured block with a pill-shaped sticker giving the year of each qualification |
| Contact | The black block at the bottom of the pile, with white text and large outlined link buttons |

## Any person's content

One block per job and per project. With many items, twenty blocks is the limit before the oldest jobs are merged into a single "earlier" block that holds a list. A block grows with its text to 70% of the screen height and then offers "more", which opens it full screen. Long names drop from the wide face to the text face in bold and wrap. An empty or missing section adds no block. No photo is used. Right-to-left scripts flip the shadow to the lower left along with the text; non-Latin scripts use Noto Sans Black for titles.

## Accessibility and fallback

The pile is a list of articles in the source in reading order, and the "list" view presents exactly that, so screen readers and keyboard users are never asked to throw anything. Keyboard: Tab moves through blocks from the top down, Enter enlarges, arrow keys nudge a block, Escape restacks. Reduced motion: blocks move directly to where they are dropped, with no flight, squash or drop-in. On a 390px phone buttons are 48px high and text 16px. Without scripts the page is the list view.

## Not this

Not Raw Brutalist, which has no colour and nothing that moves; this is loud and physical. Not Gravity Room, where every word falls and piles under weight; here only whole blocks move, and they stay where they stop. It must never soften into pastel cards with blurred shadows.
