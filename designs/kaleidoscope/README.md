# Kaleidoscope

A view down a tube at coloured glass, mirrored about its centre, with a round window of paper in the middle that carries the words. The glass is cut from the letters of the person's name. Turning the collar tumbles the pieces and brings the next part of the résumé, and every section has its own number of mirrors and its own colours. Full brief: [195-kaleidoscope](../../briefs/195-kaleidoscope.md).

**The pattern means nothing about the person.** It is worked out from the characters of the name and from nothing else. It counts no years, rates no skill, and two people of the same name get the same one. It is drawn in code; there are no picture files.

## What a visitor does

| | How |
| :--- | :--- |
| Turn the collar | Drag it round, or drag the glass. It drops into the nearest notch when let go |
| Next or previous entry | The arrows in the window, the mouse wheel over the circle, or Left and Right |
| Next or previous section (a sixth of a turn when there are six) | The two buttons naming the neighbours, Page Up and Page Down, or press a name on the collar |
| On a phone or tablet | Swipe the milled strip under the circle, turn the collar with a finger, or use the buttons |
| Read it all at once | "Read as a plain page" |

Up and Down also step entries, and Home and End go to the first and last stop once the collar has the focus. Every stop has an address (`#experience-2`).

## A name becomes glass

| Of each character | Comes from its code point |
| :--- | :--- |
| Shape | one of seven: disc, sliver, triangle, kite, hexagon, shard, petal |
| Size | one of five |
| Colour | ruby, sapphire or amber, turned by up to fifteen degrees of hue |

The place of a letter in the name decides where its piece lies and how it drifts. A letter also leaves a small chip or two of the same origin, and the first three letters each give a wide pane at the back. Capitals, accents and every script count as they are written. A name shorter than nine letters is gone through again; after forty letters it stops. The row of loose pieces under the view (in the corner on a wide screen) is the key: each letter with its piece.

The piece belonging to the job, project, skill group or course on show comes to the middle of the wedge and is outlined in every mirror. With more entries than letters the letters are used again.

## What it shows

| Section | Mirrors | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| About | 6 | `basics.name`, `label`, `location`, the first sentence of `summary` (or the newest job when there is no summary and no label); then the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | never |
| Experience | 8 | `work`, one job to a stop | there are no jobs |
| Projects | 12 | `projects`, then `extras.sideProject` | both are empty |
| Skills | 10 | `skills`, one group to a stop | there are none |
| Education | 4 | `education` | there is none |
| Contact | 3 | `basics.email`, `url`, `profiles`, `location` | there are no links |

- Sections that are left out give their arc to the others, which share the turn equally.
- A section has eight stops at most. With more than eight jobs, projects or courses, the oldest share the last stop, by title; skill groups there keep their skills. The plain page has everything in full.
- A long text goes on at the next stop. Type in the window is set in the largest of seven sizes that fits the circle; if none does, the window scrolls.
- For a name in a right-to-left script the sections run anticlockwise, and Left goes forward.
- `basics.image` is not used: the pattern stands where a photo might.

## Motion

Nothing moves by itself after the opening, in which one wedge unfolds into six. While the collar turns, the glass follows at no more than fifty degrees a second however hard the collar is spun, and the pieces grow fainter as they speed up, so the brightness of the view as a whole changes slowly. Within ten degrees either side of a section boundary the wedges widen or narrow; the part-wedge this leaves meets its own reflection at the foot of the circle, so there is never a tear. Drawing stops when the glass is at rest, off screen or in a hidden tab.

With reduced motion there is no opening and no tumbling: each stop is a still, and one still fades slowly into the next. A fade is always finished before another begins, so a key held down skips stops instead of making the glass blink.

## Without scripts or canvas

The plain page is always in the document, with headings, for screen readers. It is shown to everyone when scripts are off or a canvas cannot be had, headed by the six-fold pattern as an SVG.

## Settings

Edit `design.json` in this folder.

| Setting | Default | What it does |
| :--- | :--- | :--- |
| `glass` | `["#c2324b", "#2757c9", "#f0a830"]` | The three glass colours, as `#rgb` or `#rrggbb`. The palettes of all six sections are turned and tinted from them. A value that is not a colour is ignored |
| `sections` | all six | Which sections there are and in what order: `about`, `experience`, `projects`, `skills`, `education`, `contact`. About always comes first, as it carries the name |
| `letters` | `true` | `false` hides the row of loose letters |

## Not done yet

- The brief gives the window as "two fifths as wide" and asks it to take sixty words. It is two fifths of the shorter side of the screen, which is half of the view; two fifths of the view would hold about thirty words. It is never smaller than 300px on a screen that has its text in the window.
- On a phone the window holds the name or the section, and the text stands on a sheet below. A long entry there makes the page a little taller than the screen.
- Section names and buttons are in English, whatever the language of the résumé.
- Josefin Sans and Crimson Pro have no Arabic, Hebrew, Chinese, Japanese or Korean letters; those are shown in a typeface of the visitor's own computer.
