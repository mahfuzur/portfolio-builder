# Microfilm Reader

A grey steel reading machine in a records office basement, with a reel already threaded. The visitor winds the film: pages rush past as streaks, and the one it stops on pulls itself into focus. Each part of the résumé is a reel, each entry a frame. Full brief: [158-microfilm-reader](../../briefs/158-microfilm-reader.md).

The machine, the room and every document on the film are drawn in code. No real newspaper, archive or machine maker is shown or named, and nothing is printed about the person that the résumé does not say: a project's name is its headline.

## What it shows

| Reel | On the film | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| A, About | A catalogue card | `basics.name`; `basics.label`, or the current job when there is no label; `basics.location`; the first sentence of `basics.summary`; "see also" for the other reels | never; each line when it is empty |
| | A typed statement | the rest of `basics.summary`, then `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty |
| B, Experience | A personnel record card for each job | `work` | there are no jobs |
| C, Projects | A clipping for each project | `projects`, then `extras.sideProject` | there are none |
| D, Skills | An index | `skills`. "B1" beside a skill is reel B, frame 1: a job or project whose own text names it. Pressing it goes there. | there are none |
| E, Education | A certificate for each course, stamped with its years | `education` | there is none |
| Every reel | A return-address slip, the last frame | `basics.email`, `url`, `profiles` | there are no links |

- A frame holds about ninety words. Longer entries go on to the next frame, marked "continued".
- A reel stops at 24 frames. With more, the last frame before the slip is an index of the rest, and opens as a list with everything in full.
- `basics.image` is not used.

## Using it

- **Pick a box** to thread its reel: the glass goes white, a leader with punched holes runs through, and the first frame drops in.
- **Pull the film** along the bottom, or drag on the glass. A short pull is one frame. A flick coasts, runs past the frame by a hair, backs up and sharpens. Holding still for a moment does the same.
- **Turn the crank.** One slow turn is one frame; turning faster changes up a gear. A press on it winds one frame on.
- **Back, Forward and Contact** do the same without dragging. The wheel winds too. Pressing a frame on the strip goes to it.
- **Keyboard:** left and right arrows step, Home and End go to the ends of the reel, Page Up and Page Down change reel. Enter or Space on the crank winds one frame.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which reels are on the desk, and whether there is a slip. Without `about`, reel A is only the card with the name. |
| `opening` | `about`, `experience`, `projects`, `skills`, `education` | The reel that is threaded when the page opens. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | Which way the film runs. `auto` turns the machine round, crank on the left, when the résumé is mostly in a right-to-left script. |
| `dust` | `true`, `false` | Specks and a scratch on the glass. |
| `colors` | `machine`, `room`, `glow`, `film`, `ink`, `amber` | Hex colours of 3 or 6 digits. Anything else is ignored. |

Fonts: Old Standard TT, Cutive Mono and Barlow Condensed, with Noto Serif, Naskh Arabic and the Noto Serifs for Hebrew, Devanagari and Bengali. All SIL Open Font License, loaded at build time and served from your own site. A page in a script the typewriter has no keys for is set in Noto Serif throughout.

## Widths

At all of them the text is reflowed to the glass, and a glass with less room gets fewer words on a frame.

- **Desktop (1280px):** boxes stacked at the left, the machine in the middle, the crank at the right, the film along the whole bottom edge.
- **Tablet (820px):** the machine spans the page, with the boxes in two columns and the crank on the desk in front of it.
- **Phone (390px):** the boxes are a row of tabs, the glass fills the width, and the film sits under the thumb. On its side, tabs and crank move to either side of the glass.

## How it runs

`model.js` turns the résumé into reels and frames. `Frames.jsx` sets them as plain HTML, which is always what is on the glass when the film stands still. `tile.js` paints each frame once on to a small canvas, and `film.js` draws the moving film and the strip from those pictures. When the film stops, nothing runs.

With reduced motion there are no bands, blur or coasting, and each frame replaces the last at once. Without scripts, when they do not arrive within nine seconds, and on paper, every frame of every reel is laid out as headed sections.

## Not done yet

- The Skills reel lists skills by group, but a reference is only made where a job or project names the skill in its own words.
- The words on the machine and the forms ("Employer", "Duties", "See also") are English, whatever the résumé's language.
- Chinese, Japanese and Korean use the serif fonts of the visitor's own system.
- Text on the glass cannot be selected with the mouse, because dragging there winds the film.
- On a phone held sideways, or with many links on a small phone, a full page scrolls inside the glass.
