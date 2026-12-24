---
id: 051
slug: constructivist-poster
name: Constructivist Poster
family: movement
origin: new
layout: poster
navigation: scroll
motion: wipe
storytelling: slogans
complexity: 2
compute: light
---

# Constructivist Poster

## Direction

A wall of agitprop sheets from the 1920s avant-garde, rebuilt with nothing but code. Each screen is one poster held still in the viewport: a cream ground, a red wedge driven in from a corner, a black bar tilted at twenty degrees, and blocky capitals set along the slope. The opening sheet stacks the person's name in three shouted lines, and one plain sentence about them runs up the edge of the wedge like the caption on a banner. Cut-out figures made of coarse halftone dots, a raised hand, a megaphone, a ladder, a cogwheel, are pasted in at odd scales as if trimmed with scissors. Every section is announced as a slogan before it is explained. The mood is urgent and public.

## Visual identity

- **Palette:** paper cream `#efe6d2` ground, poster red `#d1271b` wedges, press black `#141210` for bars and reading text, halftone grey `#8b857a` dot figures, maroon `#7d140d` where red overprints black.
- **Typefaces:** Anton for slogans, always capitals, always on the slope. Oswald for labels and dates. PT Serif for explanatory text, the only upright type on a sheet.
- **Texture and imagery:** faint paper grain from an SVG noise filter. Cut-outs are SVG silhouettes filled with dots of varying size, each with a cream keyline as if cut by hand. Otherwise wedges, circles, bars and arrows. No photographs, no faces.

## Layout and navigation

Each section is a full-viewport poster, pinned while the visitor scrolls through it. Every diagonal sits at 20 degrees, so the sheets read as one series. The slogan fills the upper two thirds; the explanation sits in an upright cream box at lower right. Red squares down the left edge show which sheet is up and jump to any. On a 390px phone the angle drops to 12 degrees, the slogan breaks one word per line, and the box becomes a full-width block under the artwork.

## Signature interaction

The slogan arrives first and alone. Scrolling a little further slides the black bar along its own slope and uncovers the text box behind it, so the claim is read before the evidence, at the visitor's pace. The visitor learns that each loud line has something concrete under it: a job, a date, a result.

## Motion

Sheets change by a diagonal wipe: a hard-edged red wedge crosses the screen along the slope in half a second, linear, no blur, with the next poster underneath. The one authored moment is the opening, when the wedge drives in from the top corner and the three lines of the name appear behind its edge in turn.

## Storytelling

Every part is a slogan with its proof beneath. The person can write each slogan; these are the defaults.

| Resume part | Appears as |
| :--- | :--- |
| About | The opening sheet: name in three lines, their sentence on the wedge, a paragraph in the box |
| Experience | "THE WORK SO FAR", each job a numbered black strip on the slope: role, employer, years |
| Projects | "THINGS MADE", one red circle per project holding its title, two lines of result beside it |
| Skills | "TOOLS IN HAND", short capital words climbing a ladder cut-out, grouped by rung |
| Education | "LEARNED HERE", one arrow pointing at school, qualification and year |
| Contact | "WRITE TODAY", the megaphone cut-out with links set large along its cone |

## Any person's content

Job strips repeat, five to a sheet. With many jobs the section prints a second or third sheet of the same design, marked "sheet 2 of 3", instead of shrinking type; projects do the same at four per sheet. An empty section prints no sheet and loses its square. No photo is asked for: cut-outs come from a set of eight objects. A long name breaks one word per line and scales to its widest word. Long paragraphs are trimmed to 60 words with a "read on" link. Right-to-left scripts mirror slope and wedge, and scripts without capitals use the heaviest weight of a matching Noto face.

## Accessibility and fallback

All text is real and upright in the source; the slope is a CSS transform, so screen readers meet each slogan and then its text. With reduced motion, wipes become cuts and slogan and box show together. Arrow keys and space move sheet by sheet from the keyboard, and the squares are named buttons. At 390px nothing scrolls sideways and the squares become a 44px bottom bar. Without scripts the posters stack as one long page.

## Not this

Not Bauhaus Shapes, where the visitor picks up and turns primary shapes on a calm, balanced sheet: here nothing moves by hand and everything leans. Not Art Deco, which also wipes but in a symmetrical gold fan on black. Not Kinetic Type, because these letters never stretch. It borrows a way of composing, not a politics: no party symbols, no leaders.
