---
id: 150
slug: shopfront-street
name: Shopfront Street
family: place
origin: new
layout: strip
navigation: walk
motion: parallax
storytelling: shops
complexity: 3
compute: medium
---

# Shopfront Street

## Direction

A row of small shops, seen from the opposite pavement and painted the way a signwriter would paint them: fat shaded capitals on the boards above each window, gold lines on the glass, striped awnings, a hanging sign on an iron bracket. At the corner where the street begins, an enamel street plate bears the person's name, and one sentence about them is lettered large on the brick gable above it. A plain painted figure in a long coat stands on the near pavement. The visitor walks that figure along the street. Each shop it passes is one job, with the employer on the board and the role on the hanging sign, and the goods set out in the window are the things done there, every one with a handwritten ticket.

## Visual identity

- **Palette:** sky and render cream `#f3e7cf`, brick red `#a8452e`, shop green `#2f5a4a`, signwriter's gold `#e0a82e`, navy paint `#1f2f4f`, pavement and outline ink `#3a3835`.
- **Typefaces:** Bungee, with its shade layer, for the boards above the shops. Yellowtail for lettering on glass and hanging signs. Asap for window tickets and cards.
- **Texture and imagery:** flat gouache colour with a visible brush edge. Window goods are generic: parcels, jars, boxes, framed cards. Shops differ by colour, door and awning, never by trade, so no profession is implied. No prices.

## Layout and navigation

The street is one long horizontal band. Walking is the way along it: hold the right or left arrow key, hold either half of the screen, or turn the wheel, and the figure walks while the street passes. Stopping at a door shows the shop's name; pressing up, or clicking the window, steps closer so the window fills the view. A strip of dots along the bottom, one per shop, shows progress and accepts clicks. On a 390px phone a thumb held on either half walks, and a window opens to the full screen.

## Signature interaction

Stop at a window and the figure turns to face it, the lamp inside comes on, and the visitor reads the tickets on the goods. Projects are market stalls outside the shop they came from, so a busy job has a crowded pavement.

## Motion

Three planes pass at different speeds: rooftops and sky at a third of walking pace, the shops at full pace, and lamp posts, a tree and a parked bicycle in front at one and a half times. The figure has a six-frame walk. The authored moment is the first step, when the gable with its lettering slides away behind a lamp post.

## Storytelling

A shop is an item, and the kinds of premises along the street are the sections.

| Resume part | Appears as |
| :--- | :--- |
| About | the corner: street plate, painted gable, and a notice by the first door with the person's paragraph |
| Experience | shopfronts, one per job, newest first, with achievements as ticketed goods in the window |
| Projects | market stalls on the pavement outside the shop of the job they belonged to |
| Skills | a general store whose window is shelves of labelled jars, one shelf per skill group |
| Education | the oldest building, with a date stone over the door and certificates in the window |
| Contact | a post box and a noticeboard at the far end of the street |

## Any person's content

Each job adds one shop 320px wide. One job makes a short street of corner, shop and post box. Fifteen make a long one, and the dots let a visitor skip. A window shows five objects, and when there are many more points the card inside lists them. With no projects there are no stalls; a missing skills section means no general store. Nobody's photo hangs in any window. A long employer name is condensed on its board, then set on two lines, with the full name on the card; a long personal name wraps down the gable. Right-to-left scripts start the street at the right-hand corner and the figure walks left.

## Accessibility and fallback

Every shop is a button and a headed section, and Tab moves the figure straight to the next door, so the keyboard never requires holding a key. Enter opens the window and Escape steps back. Screen readers get the street as an ordered list of shops. With reduced motion the planes move together and the figure glides without its walk cycle. At 390px dots are 44px targets. If scripts fail the shops stack as cards.

## Not this

Not Side-Scroller, a platform game with jumps and pick-ups: here there is nothing to win. Not Night Skyline, a distant silhouette read by hovering, and not Night Train, whose scenery slides past by itself as the page scrolls. It must never use real brands or turn into a toy town.
