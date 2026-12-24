---
id: 076
slug: phone-home-screen
name: Phone Home Screen
family: screen
origin: new
layout: objects
navigation: open
motion: zoomcont
storytelling: apps
complexity: 2
compute: light
---

# Phone Home Screen

## Direction

A hand-held phone stands upright in the middle of the page, drawn entirely in CSS, and its home screen is the whole site. At the top sits a greeting widget with the person's name and one sentence about them. Under it, five rounded icons wait in a loose grid: About, Experience, Projects, Skills and Education, with a dock of contact links along the bottom edge. Every icon is a live miniature of the screen behind it, so tapping one does not swap views. The camera simply pushes in until that miniature fills the glass. Colours are a dusk-blue wallpaper of soft hills with coral, mint and mustard icons and cream text. It should feel like being lent someone's phone, unlocked, and trusted to look around.

## Visual identity

- **Palette:** wallpaper dusk `#1f2a44`, cream text `#f6efe4`, handset ink `#14161c`, coral `#ef7b5a` for Experience, mint `#7fd1b9` for Projects and Skills, mustard `#e9b949` for Education and the dock.
- **Typefaces:** Figtree for interface text. Bricolage Grotesque for the name in the widget and the large title of each app.
- **Texture and imagery:** the wallpaper is three layers of hills generated from the person's initials,. Icons are flat tiles with a 28 percent corner radius, each holding a shrunken copy of its own screen. The handset is a plain rounded slab with one speaker slit; no device maker's shapes or status icons are imitated.

## Layout and navigation

The home screen is a field of separate objects: one widget, five icons and a dock of up to four round link buttons. On a wide screen the handset is 390 by 800 pixels on a desk-coloured ground. Clicking an icon opens that app in place; a pill at the bottom of the glass, or Escape, returns home. On a 390px phone the drawn handset disappears and the real screen becomes the glass, edge to edge.

## Signature interaction

Icons are not pictures. Each one renders its app's first screen at a twelfth of full size, so a visitor who looks closely can already see the shape of the list inside. Opening one enlarges what was already there. Nothing sits behind a door: the whole person was visible from the start, only small.

## Motion

There is one kind of movement, a single continuous zoom. Opening an app scales the home screen around the chosen icon for 420 milliseconds until the miniature meets the edges of the glass, with no cut and no cross-fade; going back runs it in reverse. The authored moment is the first load: the view starts high above the desk and travels in one unbroken move through the handset and the widget until the name is at reading size.

## Storytelling

Five apps and a dock hold the resume.

| Resume part | Appears as |
| :--- | :--- |
| About | A notes app: one page in the person's voice, with a line about life outside work |
| Experience | A calendar in agenda view: one entry per job, newest first, each opening to its story |
| Projects | A gallery: a grid of generated thumbnails, each opening to one project |
| Skills | A settings-style list grouped by area, plain rows with no switches or scores |
| Education | A wallet: one pass per qualification, stacked and fanned |
| Contact | The dock: round buttons for email and profiles, always on screen |

## Any person's content

Icons are generated from the sections supplied, so a missing or empty section has no icon and the grid closes up. The agenda lists one job or fifteen and scrolls inside the glass. The gallery shows nine thumbnails and adds an "all projects" row when there are many. No photo is used: thumbnails and wallpaper are drawn from initials and titles. A long name wraps to three lines in the widget and steps down in size. For right-to-left scripts the grid and dock order mirror, and non-Latin text falls back to the matching Noto face.

## Accessibility and fallback

With reduced motion the zoom becomes an instant change. Icons are buttons in reading order, reachable by keyboard with Tab, opened with Enter and closed with Escape. Each app is a labelled region with a real heading for screen readers, and the miniatures are hidden from them. At 390px there is no sideways scroll and every target is at least 44px. Without scripts the page shows the widget, then every section as plain stacked text.

## Not this

Not Bento Grid, whose tiles differ in size, can be rearranged and expand without leaving the grid; here the icons are equal and the camera moves, not the tiles. Not One-Bit Desktop, which has draggable overlapping windows and a menu bar. It must never imitate a real phone maker's icons or status bar.
