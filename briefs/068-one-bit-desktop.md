---
id: 068
slug: one-bit-desktop
name: One-Bit Desktop
family: screen
origin: draft
layout: desktop
navigation: dragobj
motion: stepped
storytelling: files
complexity: 3
compute: light
---

# One-Bit Desktop

## Direction

A small computer screen from the middle of the 1980s in two colours only, black and white, with greys faked by checkerboard dither. A menu bar crosses the top. Below it the desktop is a fine dither pattern holding a few icons: folders labelled Experience and Projects, documents for About and Skills, a printer and a wastebasket. One window is already open in the middle with a pinstriped title bar; inside, in a chunky bitmap face, are the person's name and a sentence about them, like a note left for whoever sits down next. Everything is done by direct handling. Icons are dragged, windows are moved by their title bars and overlap one another, and a double-click opens a folder into its own window with a burst of expanding outlines.

## Visual identity

- **Palette:** screen white `#f5f5ee` and screen black `#121212` are the only colours inside the display. The display sits on a charcoal page `#2b2b2e` inside a thin grey frame `#6a6a70`.
- **Typefaces:** Pixelify Sans for menus, title bars and document text. Silkscreen for icon labels and small print. Both are set at whole multiples of their pixel size.
- **Texture and imagery:** dither patterns at a quarter, half and three quarters stand in for grey. Icons are fresh 32-pixel drawings shown at double size with hard edges. Windows have one-pixel outlines, an offset shadow, a close box and a size box. The menu bar's corner shows the person's initials in a small frame.

## Layout and navigation

The desktop fills the display inside its frame. Icons line the right edge; windows float freely and stack. Handling objects is the navigation: drag an icon anywhere, drag a window by its title bar, double-click to open. A folder opens to a window of document icons, one per job or project, and a document opens to a scrolling text window. On a 390px phone icons form a three-column grid, a single tap opens, and each window takes the full screen with its title bar and close box.

## Signature interaction

Laying things side by side. While a window is dragged only its dotted outline moves, and the window redraws where it is dropped, so two jobs or two projects can be set next to each other and compared. Dragging a document to the printer icon prints that section. The visitor handles the resume as a set of papers, not a feed.

## Motion

Nothing glides. A window opens as four nested outlines jumping from icon to frame, 40ms apiece; dragging moves in 8px steps; text scrolls a line at a time. The authored moment is start-up: the desktop pattern fills in from the top in eight bands, then the note window zooms open in its four steps.

## Storytelling

On the desktop each part is a file or a folder.

| Resume part | Appears as |
| :--- | :--- |
| About | The note window open on arrival, and an About document with the longer text |
| Experience | A folder; each job is a document named by role and year that opens to text |
| Projects | A folder; each document opens with a small dithered diagram above its text |
| Skills | A document that opens as a two-column list window grouped by area |
| Education | A certificate document that opens in a window with a ruled border |
| Contact | An address card icon opening a window of links drawn as rounded buttons |

## Any person's content

A folder window shows its documents as icons; with many documents, more than twelve, it switches to a list of name and year with a scroll bar. An empty section puts no icon on the desktop. No photo is required, and a supplied picture is dithered to black and white. Long icon labels wrap to two lines and are then cut in the middle; the full name shows in the window. Long text scrolls inside its window. Right-to-left scripts mirror the menu bar and put icons on the left. Non-Latin scripts fall back to a plain sans, and the frames and dither carry the look.

## Accessibility and fallback

The menu bar is a real menu with keyboard access, and every drag has a menu equivalent such as Open, Close and Move. Icons take focus, arrows move between them and Enter opens. A "list all files" item gives screen readers and anyone else a plain linear index. With reduced motion windows appear without the outline steps. At 390px targets are 64px. Without scripts the sections stack as open windows.

## Not this

Not Nineties Homepage, a colourful web page with a tiled background and blinking labels. Not Code Editor, one working window with a file tree and tabs. Not Phone Home Screen, where icons zoom open to fill the display. Every pixel is drawn new: no maker's logo, system font or icon set is copied.
