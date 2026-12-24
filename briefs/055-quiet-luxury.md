---
id: 055
slug: quiet-luxury
name: Quiet Luxury
family: movement
origin: draft
layout: scenes
navigation: scroll
motion: zoomcont
storytelling: showcases
complexity: 2
compute: medium
---

# Quiet Luxury

## Direction

Almost nothing is on the screen, and what is there has been given room. A warm white field fills the viewport. One headline in a high-contrast serif sits very large and a little low; the first of these headlines is the person's name, followed by one sentence about them in small type far off to the side. Each later section is a full-screen showcase: a single drawn plate with the soft tonal relief of embossed paper or folded cloth, a title, and three or four short lines. No cards, borders, icons or buttons. Showcases do not jump or slide into place. Scrolling behaves like a slow lens, so every scene is scaling slightly as it arrives, holds and gives way. Nobody here is in a hurry.

## Visual identity

- **Palette:** warm white `#f8f5f0` field, ink `#1c1a18` for headlines, stone `#b9b0a3` for plates and hairlines, shadow `#e6e0d6` for the relief's dark side, clay `#8c6a52` for the one underlined link colour.
- **Typefaces:** Bodoni Moda for headlines, at its display optical size. Hanken Grotesk for small text and for wide-tracked capital labels.
- **Texture and imagery:** plates are reliefs drawn in code, SVG lighting on simple forms: a folded sheet, a ribbed surface, a disc, a stair. Each is seeded from its section title and stays within the stone and shadow tones.

## Layout and navigation

A sequence of pinned full-screen scenes, each given two screens' worth of scroll. In a scene the headline sits lower left at up to 14vw, the plate centre right at 40 percent of the width, and the small text bottom right in a 28-character measure. A hairline at the foot carries scene numerals i to vi and jumps to each. On a 390px phone the plate takes the top half, the headline wraps to three lines below it, and scenes run at natural height while still scaling.

## Signature interaction

The scale never rests. A scene enters at 0.88, passes full size at its midpoint and leaves at 1.10 as it thins out, with the next one already rising beneath it, so the whole visit reads as a single unbroken push-in. The plate scales faster than the headline and seems nearer. The visitor's own scroll speed is the speed of the lens.

## Motion

One continuous zoom, driven only by scroll position; if the hand stops, everything stops. Opacity crosses over between scenes for the middle third of each handover. The authored moment is the ending: the zoom carries on into the last plate until its pale tone fills the screen and becomes the ground of the contact scene.

## Storytelling

Sections become unhurried showcases, one or several each.

| Resume part | Appears as |
| :--- | :--- |
| About | The opening showcase: name as headline, their sentence, a paragraph in small text |
| Experience | One showcase per recent job: employer as label, role as headline, three lines |
| Projects | One showcase per project, with the largest plates and a single result line |
| Skills | A single showcase, each area set as one wide-tracked line of words |
| Education | A quieter scene with no plate, qualifications in small capitals |
| Contact | The final scene on the plate's tone: one line and links as underlined words |

## Any person's content

Full showcases are capped at four jobs and five projects. When there are many more, the remainder appear in one "also" scene as a plain two-column list, so the page never becomes endless. A section left empty has no scene and the numerals recount. No photo is asked for; plates are generated. Headline size is solved from the longest word, so a long name wraps to three lines without dropping under 9vw. Text is held to 60 words a scene, with "continue" opening the remainder in place. Right-to-left scripts mirror each scene, and non-Latin scripts use a high-contrast display serif of their own.

## Accessibility and fallback

Every scene is a section with a real heading, and scaling is a transform that leaves reading order alone for screen readers. With reduced motion scenes sit at full size and simply follow one another. Space, arrow and page keys step scene by scene from the keyboard, and the numerals are links. At 390px text never falls below 16px. With scripting off, the scenes stack as a plain long page.

## Not this

It differs from Dark Premium in being white and borderless, with nothing to open. Showreel shares the showcases but frames them in letterbox bars and changes them by hard wipes. Worlds Within also zooms, yet into an object that holds the next world, whereas here scenes only swell and pass. Leave out monograms, gold and borrowed fashion-house cues.
