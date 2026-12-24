---
id: 122
slug: darkroom
name: Darkroom
family: stage
origin: new
layout: objects
navigation: hold
motion: fade
storytelling: prints
complexity: 2
compute: medium
---

# Darkroom

## Direction

Red light and almost nothing else. A bench crosses the lower part of the screen with three shallow trays of liquid and a timer with a sweep hand; above it a cord is strung wall to wall with sheets of photographic paper pegged along it. One print is already made and hangs at the end of the line. It shows the person's name in white letters burned out of a dark ground, and on its white border, in soft pencil, a sentence about them. All the other sheets are blank. To read one, the visitor carries it to the first tray and keeps it pressed under the developer. Slowly, out of nothing, tones gather on the paper: the darkest shapes first, then the middle greys, then fine detail and the words.

## Visual identity

- **Palette:** room `#1a0606`, safelight red `#c4201c`, tray liquid `#5a0f0d`, paper under safelight `#e9b0a0`, paper in white light `#f4f0e8`, print black `#151515`.
- **Typefaces:** Fjalla One for burned-out titles on prints, Covered By Your Grace for pencil notes on borders, Petrona for text on the backs.
- **Texture and imagery:** the whole room is multiplied by red. Liquid has a slow ripple. Pictures on the prints are generated greyscale compositions with grain: a skyline, a road, tools laid out.

## Layout and navigation

The room is a set of separate things: sheets on the line, three trays, a shelf of labelled bottles, a framed print, a box of paper, a light switch. Clicking a sheet drops it in the developer; pressing and holding on it there develops it, about two and a half seconds for a full print. It then passes through the other trays and is pegged up. On a 390px phone the line runs across the top with 72px sheets and a single large tray fills the middle.

## Signature interaction

Holding a sheet under. The timer hand sweeps while the press lasts, and letting go early leaves the print pale, though its text can be read from forty percent. A finished print, clicked, lies on the bench at reading size and turns over for the longer text. The light switch brings up white light, in which every developed print is black on near-white. The visitor reads only what they have brought out themselves.

## Motion

Everything fades. An image rises through its tones in order as opacity, a print drifts from tray to tray, and white light comes up over a full second. The authored moment is the first thing seen: the name print lying in the tray, developing by itself, then lifted to the line.

## Storytelling

| Resume part | Appears as |
| :--- | :--- |
| About | The first print, developed on load, with the paragraph written on its back |
| Experience | A sheet on the line for each job: a scene, the role as title, place and years on the border |
| Projects | Postcard-size sheets pegged between the jobs, one for each project |
| Skills | Bottles on the shelf above the bench, each label a group with its skills in small type |
| Education | A framed print on the wall, long dry, captioned with the qualification |
| Contact | The label on the box of paper at the end of the bench, listing the links |

## Any person's content

The line takes eight sheets and a second line behind it eight more. With many more than sixteen, the rest go in a folder at the bench end as a list. One job hangs two sheets on a short centred cord. A missing section leaves no sheet and no bottle. No photo is required and no portrait is drawn; pictures are generated, and a supplied picture is converted to greyscale. A long name runs to two lines and turns its print landscape. A print's face carries forty words and the back takes the long text. In right-to-left scripts the line fills from the right and the trays run right to left.

## Accessibility and fallback

Holding is never the only way. A click or Enter on a sheet in the tray develops it at the same pace with no hold, and a switch develops everything. Sheets are buttons named with their real titles from the start, and screen readers can reach every text without developing anything. Enlarged prints and white-light mode meet a 7 to 1 contrast. The keyboard has Tab across sheets, Enter to develop and L for the light. With reduced motion prints appear developed and the liquid is still. At 390px sheets are 72px. Without scripts all prints hang developed in white light.

## Not this

Not Contact Sheet, where finished frames are examined under a loupe. Not Instant Photos, whose prints are already developed and are thrown about a table. It must never keep text from assistive technology, and never name a brand of paper or chemistry.
