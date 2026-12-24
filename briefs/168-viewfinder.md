---
id: 168
slug: viewfinder
name: Viewfinder
family: machine
origin: new
layout: onescreen
navigation: knob
motion: shutter
storytelling: exposures
complexity: 2
compute: medium
---

# Viewfinder

## Direction

Your eye is against a camera. The screen is black except for a bright rectangle of view, bounded by thin yellow frame lines with a focusing circle in the middle and an exposure scale down the right edge. Through it is a drawn evening landscape with six subjects at six distances: a bench close by, a bicycle on a path, a cottage, a footbridge, a windmill, and far off a lighthouse. All but one are soft. On first sight the bench is sharp, and the caption strip under the frame gives the person's name with a sentence about them. Turning the focus ring at the bottom of the screen carries sharpness outward from subject to subject, and each one is a part of the resume. Pressing the shutter closes the blades and keeps the frame.

## Visual identity

- **Palette:** camera black `#0d0d0e`, frame-line yellow `#f4e7a1`, dusk sky `#c7d5de`, land green-grey `#5b6a59`, meter red `#e03a2d`, print paper `#f5f2ea`.
- **Typefaces:** Chivo Mono for viewfinder readouts, distances and the frame counter, Newsreader for captions and the text on kept prints.
- **Texture and imagery:** the scene is six flat SVG layers, each blurred according to how far it sits from the focused distance. The rings are drawn as knurled bands with engraved numbers.

## Layout and navigation

A single screen that never scrolls. The view sits centre, the caption strip below it, and two concentric rings curve along the bottom. The outer ring focuses, moving between subjects; the inner ring has click stops and steps through the items of the focused subject, one job or project per stop. Rings turn by dragging along them, by the wheel, or with arrow keys. The shutter button at top right keeps the current frame as a print that slides up over the view. On a 390px phone the view is portrait and the rings become two straight sliders under the thumb.

## Signature interaction

Finding focus. As the ring turns, the two halves of the image inside the central circle slide past each other, and only when they line up is the subject sharp. For a moment between subjects nothing is in focus at all. The visitor learns to stop when the halves meet, which is how a rangefinder is focused.

## Motion

The shutter is the event: five blades close to black in 80ms, hold, and reopen on the kept print. Changing an item on the inner ring fires a shorter blink. Focus changes are continuous blur, tied directly to the ring. The authored moment is the first press, when the blades shut, the frame counter turns to 1, and the print rises.

## Storytelling

Each subject is a resume part, and each item in it is one exposure on the roll.

| Resume part | Appears as |
| :--- | :--- |
| About | the bench in the foreground, already sharp, with a personal note as its print |
| Experience | the cottage, one exposure per job chosen with the inner ring |
| Projects | the footbridge, each project a frame with a title, a story and a result |
| Skills | the bicycle and its panniers, with skill groups listed on a single print |
| Education | the windmill on the ridge, a frame for every course with its year |
| Contact | the lighthouse at the far limit of focus, whose print lists the person's links |

## Any person's content

Captions always appear in sharp type under the frame, so blur is never needed to read. The inner ring takes twenty-four stops, one roll; with many projects a second roll is loaded and the counter says so. One job gives a ring with a single stop, drawn without clicks. A subject whose section is empty or missing is left out of the landscape, and the focus ring skips its distance. No photo is asked for. A long name runs over two lines of the caption strip, and long text scrolls inside the print. Right-to-left scripts mirror the scene and the ring direction, and non-Latin captions use Noto Serif.

## Accessibility and fallback

With reduced motion the blades do not animate and focus changes cut from one subject to the next. Both rings are slider controls and the shutter is a button, so the keyboard does everything; Space fires the shutter. Screen readers hear the focused subject's name and current item, and each print as a heading with text. At 390px sliders have 48px thumbs. Without scripts the prints are listed in order under a still of the scene.

## Not this

Not Contact Sheet, rows of small frames examined with a loupe; this is one live view focused by hand. Not Darkroom, where prints are held in developer, and not Microscope, an eyepiece that changes magnification. It must never ask for camera access.
