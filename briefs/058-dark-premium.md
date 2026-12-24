---
id: 058
slug: dark-premium
name: Dark Premium
family: movement
origin: draft
layout: scenes
navigation: open
motion: lightsweep
storytelling: cases
complexity: 2
compute: medium
---

# Dark Premium

## Direction

A studio at night with one lamp moving through it. The ground is deep charcoal, panels are a shade lighter with borders a single pixel thin, and spacing is measured so that nothing touches or crowds. The first scene sets the person's name in a calm medium-weight sans, one sentence about them in an italic serif, and a bordered preview of their latest work resting below like an object on a plinth. Each later scene is one large preview panel. Previews are not screenshots: they are line diagrams drawn from the work itself, a few nodes, a curve, a stack of bars. A broad, soft band of warm light travels slowly across every scene, catching borders and the top edge of each panel as it passes, then leaving them dark again.

## Visual identity

- **Palette:** charcoal `#121315` ground, panel `#1b1d20`, border `#2e3136`, text `#e9e6df`, muted `#8f9299` for labels, lamp `#f2d7a6` for the sweep and the one accent.
- **Typefaces:** Manrope for the name, titles and interface. Instrument Serif italic for the opening sentence and pull lines.
- **Texture and imagery:** film grain at three percent from an SVG noise filter and a slight vignette. Previews are one-pixel line drawings generated from each case: stages as nodes, a result as a rising or falling curve. With no data a preview is the title's first letter in outline.

## Layout and navigation

Full-screen scenes follow one another down the page. A scene has a label row at the top (index, kind, year), a 16:10 preview panel across 64 percent of the width, and a title with one line under it. Opening is how anything gets read: clicking a preview expands that panel in place until it fills the scene and becomes the case study, set in three bordered blocks. Escape or the close control returns it. On a 390px phone previews run full width and a case opens as a full-screen sheet with its close button at bottom centre.

## Signature interaction

The lamp follows attention. When a case opens the travelling light stops, draws back to the upper corner of the panel and holds there as a steady key light on the first heading for as long as the case stays open. Closing releases it to wander again. The visitor learns one rule without being told: whatever is open is what is lit.

## Motion

The sweep is a band a third of the screen wide, tilted 20 degrees, crossing in nine seconds and resting four. It brightens borders and lifts panel surfaces slightly; text is untouched. The authored moment is the lamp's first pass: the screen starts black, and that pass is what reveals the name, letter by letter.

## Storytelling

A scene per part, with a preview that opens into a case.

| Resume part | Appears as |
| :--- | :--- |
| About | The opening scene; opens to a short profile: what they do, how they work, life outside it |
| Experience | One scene per job with a line timeline as preview; opens to duties and outcomes |
| Projects | One scene per project; opens to problem, approach and result in three blocks |
| Skills | A bordered matrix of skills; opening one lists the cases that used it |
| Education | A compact scene of bordered rows; a row opens to subject and notes |
| Contact | The last scene, where the lamp rests on a single panel of links |

## Any person's content

Six cases get full scenes, chosen by the person or by recency. When there are many more, the rest go into an index scene of bordered rows that open the same way. Case blocks with nothing supplied are dropped, never shown empty, and a missing section has no scene. No photo is needed; previews are generated. A long name wraps and scales down to 32px at the least. Long text scrolls inside the opened panel at a 62-character measure. Right-to-left scripts mirror the layout and the direction of the sweep; non-Latin text is set in a sans of similar weight.

## Accessibility and fallback

Previews are buttons that report their expanded state; focus moves into an opened case and returns to its preview on close. With reduced motion the light does not travel: it sits as a still highlight on the active panel's top border. Arrow keys move between scenes from the keyboard and Enter opens. Screen readers get each case as a headed region. At 390px controls are 44px. Every case shows expanded when scripts are unavailable.

## Not this

Not Quiet Luxury, which is white and borderless, opens nothing and never stops scaling. Not Monoline Dark, a single keyboard-driven table with a lime mark. Not Film Noir, with its illustrated streets, blind shadows and narration. The light here is warm white only: no purple gradients, no glowing blobs, no glass.
