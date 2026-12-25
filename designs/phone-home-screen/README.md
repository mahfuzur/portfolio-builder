# Phone Home Screen

A phone lies on a desk, unlocked, and its home screen is the whole site. Each part of the résumé is an app, and each icon is that app: the same screen, only small. Opening one moves the camera in until the little screen fills the glass. Full brief: [076-phone-home-screen](../../briefs/076-phone-home-screen.md).

## What a visitor does

- **Comes down to the desk.** The view starts high above it and drops, in one move, to the phone and the name on it. Any key or press lands at once.
- **Looks at the icons.** They are not pictures. The titles, jobs, pictures and rows in them are the real ones.
- **Opens an app.** Tap it, or Tab and Enter. The home screen grows round the icon for 420 milliseconds until the icon is the screen.
- **Goes further in.** The date squares in the agenda, the pictures in the gallery and the passes in the wallet are small screens too, and open the same way.
- **Comes back** with Home, Back or Escape. An icon keeps showing where the visitor left off in it.
- **Gets in touch** from the dock, which stays on the glass in every app.

## What it shows

| Part | Comes from | Hidden when |
| :--- | :--- | :--- |
| Widget | `basics.name`; the first sentence of `basics.summary` (or of `extras.why` or `extras.how`); `basics.label`; the place | never; empty lines go |
| **About**, a note | `basics.summary`, `extras.why`, `extras.how`, `extras.next`, `extras.outside` (or `interests`), and every link when there are more than the dock holds | all are empty |
| **Experience**, an agenda | one entry per job; each opens to its dates, `summary` and `highlights` | there are no jobs |
| **Projects**, a gallery | one picture per project, nine at first, then "All projects"; `extras.sideProject` stands under "On the side" | there are neither |
| **Skills**, a settings-style list | one group per area, one plain row per skill | there are no skills |
| **Education**, a wallet | one pass per qualification, fanned | there is none |
| Dock | `basics.email`, `basics.url`, `basics.profiles`: the first four | all are empty |

The hills on the wallpaper are grown from the person's initials. The ridge in the middle of each project picture is its title, one point for each letter, and each pass carries the ridge of its school.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education` | Which apps there are, and their order. |
| `intro` | `true` or `false` | The drop to the desk on the first load. |
| `colors.wallpaper`, `colors.text` | a hex colour | The home screen and the words on it. If the two are too close to read, the text turns ink or cream. |
| `colors.about`, `experience`, `projects`, `skills`, `education`, `dock` | a hex colour | The colour of each app and of the dock. Their words are set in ink or cream, whichever reads better. Skills uses its colour for the rows and a dark shade of it for the page. |
| `colors.handset`, `colors.desk` | a hex colour | The slab and the desk under it. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: Bricolage Grotesque for the name and titles, Figtree for the rest, Noto Sans (with its Arabic and Hebrew cuts) for other scripts. Chinese, Japanese and Korean use the visitor's own typeface.

## Widths

- **Desktop (1280px):** the handset, 390 by 800 at most, stands in the middle of the desk between a plant, a notebook and a slip of paper.
- **Tablet (820px):** a larger handset, 526px wide and up to 1032px tall, with its own type sizes. The desk shows at the edges.
- **Phone (390px):** no handset. The view falls through its frame and the real screen becomes the glass, edge to edge. Held sideways, the name stands beside the icons.

Right-to-left résumés mirror the icons, the dock and every screen. With reduced motion the zoom and the drop are instant changes. Without scripts, and on paper, the page is the widget and then every section as plain stacked text.

## How it is built

`model.js` turns the résumé into apps. `Zoomer.jsx` is the camera: it is given a page and some screens, shrinks each screen onto its place in the page, and on opening moves the page and the screen together, so there is only ever one copy of each. The home screen, Experience, Projects and Education each use it. `hills.js` and `Landscape.jsx` draw the landscapes, `Desk.jsx` the desk, `apps.jsx` the five apps.

## Not done yet

- "A twelfth of full size" is taken by area: an icon is 29% of the glass wide. At a twelfth of the width it would be 31px, too small to read or to press. The icon is a square, so it shows the top of the screen, and the rest is uncovered as it opens.
- Skills shares its mint with Projects, as the brief asks, but sets it as rows on a dark page so that the two icons are easy to tell apart.
- The desk carries a few flat drawings (plant, notebook, paper, lamp, cable) that the brief does not mention. They give the first move something to fall past.
- On a phone held sideways the icons are smaller, and the screens in them too small to read.
- The browser's Back button leaves the page; it does not close an app.
- App names, month names and small labels are in English, whatever language the résumé is in.
- Looked at only in Chrome.
