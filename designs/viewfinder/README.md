# Viewfinder

Your eye is against a camera. In the bright rectangle is a drawn evening landscape with six things standing at six distances, and only one of them is sharp. Turning a ring brings the others into focus one at a time, and each is a part of the résumé. Full brief: [168-viewfinder](../../briefs/168-viewfinder.md).

The landscape, the rings and the finder's markings are drawn in code and invented for this design. It never asks for the visitor's camera.

## What a visitor does

- **Turns the outer ring.** The view swings round and the sharpness travels outward. In the circle, the upper and the lower half of the picture slide past each other. When they meet, the subject is sharp. In between, nothing is.
- **Turns the inner ring.** It steps through the jobs, projects or courses of that subject, one click each, with a short blink of the shutter.
- **Presses the shutter.** Five curved leaves close, the counter moves on, and the frame comes up as a print with the full text. Pressing it again takes the next frame, so the whole résumé can be read with one button.

| | How |
| :--- | :--- |
| Focus | Drag the outer ring or the view, use the mouse wheel over them, press a name on the ring or a thing in the landscape, or Left and Right |
| Frames | Drag the inner ring, the wheel over it, press a number, or Up and Down |
| Shutter | The button at the top, or Space |
| With a print up | Left and Right for the frame before and after, Up and Down to scroll it, Escape to put it away |
| Kept frames | Press the counter to bring back the last one |

## What it shows

| In the landscape | Comes from | Left out when |
| :--- | :--- | :--- |
| Bench, 2 m | `basics.name`, `label`, `location`, the first sentence of `summary` (or the newest job). Its print: all of `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | never: it carries the name |
| Bicycle, 5 m | `skills`, all groups on one print | there are none |
| Cottage, 15 m | `work`, a frame for each job, newest first. The lit window moves on with every job | there are none |
| Footbridge, 40 m | `projects`, then `extras.sideProject`. One lantern for each, up to 24, and the lantern of the chosen one is lit | both are empty |
| Windmill, 300 m | `education`, a frame for each. The sails turn a little with every one | there is none |
| Lighthouse, ∞ | `basics.email`, `url`, `profiles`, `location` | there are no links |

When a subject is left out its hills stay, and the ring has no mark for it. `basics.image` is not used.

The inner ring has 24 stops, one roll. After the 24th a second roll is loaded, the numbers start at 1 again and the line under the finder says "roll 2".

## What the readings count

None of them is a claim about the person.

| Reading | Counted from |
| :--- | :--- |
| Metres on the ring and under the finder | The drawing. They are fixed, and belong to the six things in it |
| "Reads in 20 s" | The words on that print, at 200 words a minute, to the nearest 5 seconds |
| The needle on the scale at the right | The same words against the average print of this résumé. +1 is twice as many, −1 is half. It drops to the bottom while nothing is in focus, because there is nothing to measure |
| The counter, "02 of 11 kept" | The different frames this visitor has kept since opening the page, and how many the résumé has. Nothing is stored |
| "Job 2 of 3", "Frame 4 of 11" | The place in the résumé's own lists |

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `skills`, `experience`, `projects`, `education`, `contact` | Which subjects stand in the landscape. Their distances are fixed. Without `about` the bench stays, with the name, label and place only |
| `assist` | `true` or `false` | Whether the focus ring settles on a subject when it is let go close to it. With `false` it stays exactly where it is left |
| `colors.body`, `lines`, `sky`, `land`, `meter`, `paper` | a hex colour, `#rgb` or `#rrggbb` | The camera, the frame lines and lit things, the sky, the land, the needle and everything red, and the prints. All tones of the landscape are mixed from these. Keep `body` dark, `lines` and `paper` light: values that would make words unreadable are ignored |

Fonts: Chivo Mono and Newsreader, with Noto Serif, Noto Naskh Arabic and Noto Serif Hebrew for letters those lack (all SIL Open Font License), loaded at build time and served from your own site. Chinese, Japanese and Korean use the visitor's own fonts.

## Widths

- **Desktop (1280px):** a wide finder with the counter on its left and the shutter on its right. The rings curve up around the caption like the front of a large lens. A print has its picture on the left.
- **Tablet (820px, upright):** an almost square finder under a row with the counter, the help and the shutter, a larger caption, and prints with the picture on top.
- **Phone (390px):** a portrait finder. The rings are two straight sliders with 48px thumbs, and a print covers the caption as well.

The page is one screen. In a window lower than 580px it keeps that height and scrolls.

## Other states

- **Right-to-left résumés** mirror the landscape, the finder and both rings.
- **Reduced motion:** the shutter leaves do not move, focus cuts from one subject to the next and prints appear at once. The subject reached is sharp straight away; the things in front of it and behind it stay soft.
- **Fast turning:** the blink on the inner ring is held to two a second, so that it never flickers.
- **Without scripts:** the finder is a still picture with the bench sharp, and every print follows below it in order.
- **Screen readers:** both rings are ordinary range controls that say the subject and the frame, and each print is a dialog with a heading.

## How it is built

`Scene.jsx` draws the sky and the six layers once. The finder, the two halves of the circle and the prints all reuse those drawings. `optics.js` says where the camera points and how soft each layer is for any position of the ring. While a ring turns, `Finder.jsx` writes that to the page directly, outside React. `model.js` turns the résumé into subjects and frames.

## Not done yet

- The words on the rings, the help and the readings are in English whatever language the résumé is in.
- A very long unbroken word in the first sentence can run a little over the inner ring on a desktop or tablet. It is whole on the print.
- The brief asks that a missing distance be skipped on the ring. It is, but the marks that remain are evenly spaced, not spaced by their distance.
