---
id: 157
slug: aquarium
name: Aquarium
family: place
origin: new
layout: onescreen
navigation: hold
motion: float
storytelling: species
complexity: 2
compute: medium
---

# Aquarium

## Direction

The browser window is the front glass of one large tank. Blue-green water deepens toward the bottom, pale sand and a few rounded rocks sit along the floor, and sea plants lean in a slow current. Fish of several kinds cross at their own speeds and nothing ever leaves the frame. Mounted on the tank's wooden surround, lower left, is the sort of placard a public aquarium fixes beside an exhibit: it gives the person's name and a sentence about them, then a key of silhouettes. Each kind of creature stands for one part of a resume, and each animal is one item. Press a finger to the glass and keep it there, and the nearest fish turns, swims over and hovers at the fingertip while its label opens beside it.

## Visual identity

- **Palette:** deep water `#0e4a5a`, surface water `#57b6b2`, sand `#e7d6ad`, coral accent `#f2785c`, placard cream `#f7f1e1`, placard text `#17323a`.
- **Typefaces:** Fraunces for the placard heading and species names, Mulish for label text and the key.
- **Texture and imagery:** flat two-colour fish built from a body, tail and one eye, in twelve body shapes. Light enters as four broad slanted bands from the top. Bubbles are plain outlined circles.

## Layout and navigation

A single screen with no scrolling at any size. The water fills it, the placard with its key sits on the frame, and labels open inside the glass next to the animal they describe. Holding is the one action: 300ms of pressure anywhere calls the nearest creature, and holding a silhouette in the key calls the next one of that kind. A label stays open after release until the visitor holds elsewhere. On a 390px phone the tank is portrait, shows fewer fish at once, and the key becomes a row of silhouettes along the bottom edge.

## Signature interaction

The approach. While the finger stays down a ring spreads slowly on the glass, and the chosen fish leaves its path, curves over and stops nose-first at the ring, fins still working. Lift the finger early and it loses interest and wanders off, which teaches patience.

## Motion

Every creature drifts on a looping path with a slight bob, and tails beat faster when speed rises. Plants sway on a six-second cycle and bubbles climb in loose strings. The authored moment is the opening: the tank is empty for a breath, then one shoal enters from the left and passes behind the name placard as the light bands brighten.

## Storytelling

One kind of creature for each resume part.

| Resume part | Appears as |
| :--- | :--- |
| About | the placard on the frame, with a longer note when its heading is held |
| Experience | large slow rays, one per job, labelled with employer, role and years |
| Projects | a shoal of small bright fish, one per project, each with a short story |
| Skills | sea plants rooted in the sand, one plant per skill group with named fronds |
| Education | starfish resting on the rocks, each naming a course and where it was taken |
| Contact | a hermit crab by the placard that opens the person's labelled links |

## Any person's content

The tank shows fourteen swimmers on a wide screen and eight on a phone. With many projects the rest wait behind the rocks and swap in whenever a fish is released, while the key can still call any of them. One job means one ray with the water to itself. A species whose section is empty or missing is absent from both tank and key. No photo is involved. A long name wraps on the placard, which grows upward to fit, and long label text scrolls inside a label capped at half the screen height. In right-to-left scripts the placard moves to the lower right and labels open toward the left, with non-Latin text in Noto Sans.

## Accessibility and fallback

With reduced motion the fish hold still in a pleasing arrangement and a called fish is simply ringed. The key is a list of real buttons, so keyboard users Tab through creatures and press Enter where others would hold; a held press is never required. Screen readers get the same list as headings and text. On a 390px phone the hold target is the whole glass, so precision is not needed. If the canvas cannot draw, the placard and a plain list remain.

## Not this

Not Ocean Depths, a scrolling descent through layered zones; this tank is one fixed view. Not Snow Globe, which is shaken to change its scene, and not Darkroom, where holding develops a print. It must never become a screensaver that hides the content.
