# One-Bit Desktop

A small computer screen from the middle of the 1980s, in black and white points and nothing else. The résumé is a set of papers on it: folders, documents, a printer and a wastebasket, with one note left open in the middle for whoever sits down next. Full brief: [068-one-bit-desktop](../../briefs/068-one-bit-desktop.md).

## What a visitor does

| | Mouse | Finger | Keys |
| :--- | :--- | :--- | :--- |
| Open an icon | Double-click, however slowly | Tap | Arrow keys move between icons, Enter opens |
| Move a window or an icon | Drag it: a dotted outline goes along in steps of 8 pixels | The same; in a folder, hold a paper for a moment first | Move, in the File and Window menus: arrow keys, then Enter |
| Resize a window | Drag the box in its corner | The same | Window > Size |
| Compare two papers | Lay them next to each other. A paper opens in the emptiest spot, level with the last one | The same, one above the other | Window > Side by side |
| Print a part | Drop a paper or a folder on the printer | The same | File > Print |
| Put a paper aside | Drop it on the wastebasket or anywhere on the desktop. Nothing is lost: drag it back, or View > Clean up | The same | File > Throw away, Put on desktop, Put back |
| Close | The box in the title bar | The same | Escape |

The View menu also changes the grey of the desktop and shows a folder by icon or by name. The menu with the initials holds the note, "List all files" (everything as one plain text) and "Start again".

## What it shows

| On the desktop | Comes from | Left out when |
| :--- | :--- | :--- |
| The note | `basics.name`, `label`, `location`, the first sentence of `summary`, and `image` dithered to black and white | never; each line only when empty |
| Experience, a folder | `work`: a paper for each job, named by role and year | there are no jobs |
| Projects, a folder | `projects`, then `extras.sideProject` | there are neither |
| About | the whole `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty |
| Skills | `skills`, grouped, in two columns | there are none |
| Education, a certificate | `education`, one certificate each | there is none |
| Contact, an address card | `email`, `url`, `profiles` as rounded buttons | all are empty |

- **The solids.** Every distinct keyword in the projects owns one plain solid: a ball, a cube, a cone and so on. A project's picture is a still life of its keywords, with the key below the text, so two projects laid side by side show what they share. The picture on the note gathers the first six. A project without keywords gets solids chosen from its name, and no key. After twelve keywords the shapes repeat.
- **The strip of years** on a job or project runs over the whole career, black where that paper falls. The scale is the same on every paper.
- **Dates.** A job without an end date runs to now. A project without one gives only the year it began, since nothing says whether it still goes on.
- **More than twelve papers** in a folder become a list of names and years.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which files are on the desktop. The note always is; without `about` it loses its sentence. The order does not follow this list. |
| `pattern` | `"light"`, `"medium"` or `"dark"` | The grey of the desktop when it starts. |
| `openWith` | `"double"` or `"single"` | How many clicks of a mouse open an icon. A tap always opens. |
| `startUp` | `true` or `false` | Whether the desktop fills in band by band first. |
| `colors.white`, `colors.black` | a hex colour, `#rgb` or `#rrggbb` | The only two colours inside the screen. Swap them for a dark one. |
| `colors.page`, `colors.frame` | a hex colour | Around the screen. |

## Widths

- **Desktop (1280px):** icons down the right edge, windows anywhere else, two papers across.
- **Tablet (820px, upright):** the same desktop with larger title bars and menus. Papers stop at half the height, so that two fit one above the other.
- **Phone (390px):** the note stands at the top with the icons in rows of three below it. A tap opens a window over the whole space under the menu bar, and arrows at its foot lead to the next paper in the folder. Nothing is dragged; the menus do it.

A name in a right-to-left script mirrors the menu bar and puts the icons on the left. With reduced motion windows simply appear. Without scripts, or if they never arrive, the files stand open one below the other, and that is also what is printed.

## Fonts

Pixelify Sans and Silkscreen (SIL Open Font License), loaded at build time and served from your own site. Both are used only at whole multiples of their own pixel: 22px and 33px and up for the first, 16px for the second. Scripts they lack use a plain sans on the visitor's device.

## How it is made

Everything is drawn by the code in this folder. `bits.js` holds the sheets of points, `icons.js` the icons, `solids.js` a very small ray tracer that dithers the still lifes. `model.js` turns the résumé into files, `papers.jsx` writes them, `Desk.jsx` carries them about, and `Window.jsx` and `Menu.jsx` are what they say.

## Not done yet

- The words the desktop adds itself (menus, folder names, the headings in About) are in English whatever the résumé's language.
- On touch screens text scrolls smoothly under the finger. With a wheel, the keys and the scroll bar it goes a line at a time.
- On an ordinary screen of one pixel per point, some browsers draw the upright strokes of the small text a pixel wider than the rest.
- The brief gives a phone window the full screen. Here the menu bar stays above it, because Print and Put back live there.
