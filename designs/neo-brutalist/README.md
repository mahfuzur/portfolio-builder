# Neo-Brutalist

A heap of chunky cards in loud flat colours, with thick black outlines and solid black shadows. The visitor picks them up and throws them. Full brief: [050-neo-brutalist](../../briefs/050-neo-brutalist.md).

## What a visitor does

- **Throw a block.** Press on it and its shadow jumps from 8px to 18px: it is in the hand. Let go at speed and it flies, flattens against the edge of the window, comes back with two thirds of its speed and lies where it stops. The next block gives a small hop.
- **Enlarge a block.** Double-click it, press its button, or press Enter. It comes to the middle and shows everything it holds.
- **Stack** gathers the heap again. **List** lays every block out in one plain column.
- **By keyboard:** Tab goes through the blocks from the top down and brings each to the front, Enter enlarges, the arrow keys nudge (with Shift, further), Escape closes an enlarged block and otherwise restacks.

## What it shows

| Block | Comes from | Left out when |
| :--- | :--- | :--- |
| Yellow, on top | `basics.name`, `label`, `location`, the first sentence of `summary`; behind "More": the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | never |
| Pink, one per job | `work`: years on the tab, three highlights, the others when enlarged | there are no jobs |
| Blue, one per project | `projects`, then `extras.sideProject` | there are none |
| Mint | `skills` | there are none |
| Ground colour | `education`, each with its years on a pill | there is none |
| Black, at the bottom | `basics.email`, `url`, `profiles` | all are empty |

The heap holds twenty blocks at most. Beyond that the oldest jobs are gathered in one "Earlier jobs" block with a list in it. If there are too many projects even then, the oldest of those are gathered the same way, and at least four blocks are kept for jobs. A block grows to 70% of the screen height; what does not fit is behind "More".

A name or title is set in the wide face when it is in Latin letters and its words are short enough. Otherwise it is set in the text face in bold, or in Noto Sans Black for other scripts, and wraps.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"pile"` or `"list"` | What the page opens as. The visitor can still switch. |
| `sticker` | up to 9 letters, or `""` | The word on the starburst. Empty takes the sticker off. |
| `tilt` | `0` to `6` | The most a block may lie askew, in degrees. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which blocks exist, and their order from the top of the heap down. |
| `colors.ground`, `colors.ink` | a hex colour | The page, and the outlines, shadows and text. |
| `colors.about`, `work`, `projects`, `skills`, `education` | a hex colour | The fill of each kind of block. Its text takes whichever of ink and ground reads better on it. |

Fonts: Lexend Mega, Space Grotesk, Space Mono, and Noto Sans with its Arabic and Hebrew companions (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a wide heap in the middle with room to throw to every side. The about block enlarges to 960px, the others to 720px.
- **Tablet (820px):** the heap spreads down the taller screen, so more of each block shows. Blocks can be thrown to the top and the bottom.
- **Phone (390px):** the heap fills the width and the page does not scroll. A block is as wide as the screen and could not lie beside the heap, so a swipe sends it off the screen. The bar counts what is left, the last block bounces off the edges, and "Stack" brings all of them back.

With reduced motion, blocks go straight to where they are dropped, with no drop-in, flight or squash. Without scripts the page is the list.

## Not done yet

- **"More" does not fill the whole screen.** The brief asks for full screen; here the block grows to a large card that scrolls inside, up to 960px wide on a desktop and almost the whole screen on a phone. The heap stays visible behind it.
- **Chinese, Japanese and Korean titles** use the heaviest font of that script on the visitor's own device. Noto Sans Black for those scripts would add several megabytes to every built site.
- **The words of the design itself** ("More", "Get in touch", the tab names) are in English, also when the résumé is not.
