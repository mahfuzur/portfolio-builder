---
id: 061
slug: glass-gradient
name: Glass Gradient
family: movement
origin: draft
layout: depth
navigation: layers
motion: float
storytelling: sheets
complexity: 2
compute: medium
---

# Glass Gradient

## Direction

Colour comes first: a slow gradient of peach, lilac and sky blue with a few large rounded forms, a sphere, a pill, a ring, hanging in it out of focus. In front of them, stacked at different depths, are sheets of frosted glass with a hairline of white along the upper edge. Each sheet is a section. The front one carries the person's name and one sentence about them in dark, sharp type, and the sheets behind show through as blurred shapes and ghosted headings. At the side is a small panel like the layer list in a drawing tool: one line per sheet, each with an eye switch. Turning a sheet off lifts it away and brings the next into focus. Everything drifts a little, each depth at its own rate, like objects hanging in still water.

## Visual identity

- **Palette:** peach `#ffc9a8`, lilac `#c9b6ff` and sky `#a8d8ff` for the gradient and forms, glass tint `#ffffff` at just over half opacity, ink `#1d1b2e` for text, plum `#4b3b8f` for switches and links.
- **Typefaces:** Outfit for the name and headings. Figtree for reading text and the layer list.
- **Texture and imagery:** sheets use a 24px background blur, a one-pixel white inner edge and fine noise to stop banding. The forms behind are SVG shapes with soft radial shading. No photographs and no icons beyond the eye.

## Layout and navigation

Six sheets sit one behind another, each set 28px down and across from the sheet in front, four percent smaller and more blurred. The layer list stands to the left on a wide screen. Its switches are the navigation: turn the front sheet off and the one behind becomes sharp and readable; click a sheet's name to solo it; "show all" restores the stack. On a 390px phone sheets fill the width, those behind peek 12px above the front one, and the list becomes a bottom drawer of round 48px switches.

## Signature interaction

Peeling the person back in any order. A visitor can switch off Experience and Projects and read Skills directly, or keep only two sheets and see one through the other. The stack that remains is their own cut of the resume, and the address updates so that cut can be shared. They learn that nothing here is ranked for them.

## Motion

Each sheet bobs on a slow curve of six to ten seconds and a few pixels, every depth out of step with the others; the forms behind take half a minute to cross. A sheet switched off floats up 40px and fades while the rest ease forward. Its authored moment is the stacking, as sheets arrive from the back one by one and the name sheet settles last.

## Storytelling

The stack holds one frosted sheet per part.

| Resume part | Appears as |
| :--- | :--- |
| About | The front sheet: name, their sentence and a short paragraph |
| Experience | The second sheet: jobs as rows split by white hairlines, years on a small glass pill |
| Projects | The third sheet: a two-column grid of inset glass tiles, title and two lines each |
| Skills | The fourth sheet: rounded pills grouped under area headings |
| Education | A shorter fifth sheet with one row per qualification |
| Contact | The rearmost sheet, which cannot be switched off, with links as large pills |

## Any person's content

A sheet grows with its content up to 80 percent of the screen height and then scrolls inside. With many jobs, rows past the eighth tighten to a single line each. Project tiles stop at eight with "show all". An empty section has no sheet and no line in the layer list, and the stack closes up. No photo or avatar circle is used. A long name wraps to two lines on the front sheet. Long paragraphs keep a 64-character measure. Right-to-left scripts mirror the offset of the stack and the side of the list; for non-Latin text Outfit gives way to a face that covers it.

## Accessibility and fallback

The switches are labelled toggles such as "Show Experience". They change only what is in front; screen readers always receive all sheets in order as headed sections. With reduced motion nothing drifts and switching is a plain cross-fade. Everything is reachable by keyboard with a plum focus ring. Where background blur is unsupported or more contrast is requested, sheets turn nearly opaque white. At 390px text is 16px and never sits on bare colour.

## Not this

Compared with Floating Panels there is no dark room and no flying camera. Anatomy Atlas also peels layers, but in a fixed order and with a wipe. Paper Sheets stacks opaque flat-coloured paper that grows when tapped. Body text must never sit straight on moving colour, and there is no neon or dark glow.
