# Paper Diorama

A shelf of shadow boxes. Each is a deep walnut frame with sheets of cut paper standing one behind another and a warm lamp at the back, so the nearest sheet is a dark silhouette and the farthest glows. Drag, and the box turns under the hand: near paper slides a long way, far paper hardly at all. Keep dragging and the next box arrives. Full brief: [173-paper-diorama](../../briefs/173-paper-diorama.md).

## What a visitor does

- **Watches the lamp come on.** The back sheet of the first box warms from grey to amber, then each sheet and its shadow, from back to front.
- **Looks round a corner.** Dragging, or swiping sideways, turns the box up to fifteen degrees. It follows the hand, coasts briefly when let go, and stays where it is left. Past the edge the shelf slides on to the neighbour.
- **Chooses a piece of paper.** A banner, lantern, tag or step puts its story on the mat below, and the sheets in front of it part like stage flats. Choosing it again puts them back.
- **Follows a pennant.** Every boat in the harbour flies one link.
- **Goes straight to a box** with the miniatures on the shelf. Each box can be linked to: `#about`, `#experience`, `#projects`, `#skills`, `#education`, `#contact`.

| | Keyboard | Mouse | Touch |
| :--- | :--- | :--- | :--- |
| Look to the side | Left or right arrow | Drag, a sideways wheel, or the arrows on the shelf | Swipe sideways a little, or the arrows on the shelf |
| Next box | The same arrow again | Drag further, or press a miniature | Swipe further, or press a miniature |
| Read an item | Tab to it, Enter; Escape goes back to it | Click | Tap |

Tab brings the box that holds what it lands on. Up and down, by wheel, finger or key, are always left to the page and to a story long enough to scroll.

## What it shows

| Box | Comes from | Not on the shelf when |
| :--- | :--- | :--- |
| About: a hillside house with one lit window | `basics.name` cut through the mat; the first sentence of `summary` on the banner (else `label`, else the newest job); `label` and `location`; the rest of `summary`; tags for `extras.why`, `how`, `outside` with `interests` | never, since it carries the name |
| Experience: a street | `work`, a pair of house fronts and a banner for each job, the newest nearest | there are no jobs |
| Projects: paper lanterns at night | `projects`, then `extras.sideProject` | there are no projects |
| Skills: a stand of trees | `skills`, a tree for each group, its keywords on leaves | there are none |
| Education: a school at the top of steps | `education`, a step for each course | there is none |
| Contact: a harbour | `email`, `url`, `profiles`, a boat each; `extras.next` on the mat | there is nothing to link to |

- **Many:** from the seventh job on, the oldest share the rearmost house fronts as "Earlier". The sixth course on share a step, the eighth skill group on share a tree. After twelve lanterns a paper moon holds the rest. The harbour takes six boats (five on a phone or tablet); the mat lists every link in full.
- **One job** is a single row of houses with its banner across the open sky.
- `extras.next` and `sideProject` move to tags in the first box when their own box is missing.
- A first sentence longer than 150 characters stays on the mat and the banner carries the label.
- The photo is not used. The scenes are pictures of a section, not of the person's life, and show no real place.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which boxes stand on the shelf, and their order. The first box always stays, with the name and the banner; leaving out `about` takes its tags and story away. |
| `colors.lamp` | a six-digit hex colour | The lamp: skies, lit windows, lanterns and the light through the paper. Ignored if it is too dark to shine. |
| `colors.frame` | a six-digit hex colour | The wooden frames and the shelf. Ignored if it is too pale for the lettering on it. |
| `colors.wall` | a six-digit hex colour | The wall behind the shelf. Ignored if it is too pale. |

Fonts: Petrona and Jost, and Noto Sans (with its Arabic and Hebrew cuts) for other scripts. All under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a wide box. The name runs along the mat with the story beside it, every skill hangs on its tree, and the miniatures have their names.
- **Tablet (820px, upright):** a nearly square opening. Lanterns two by two, boats two abreast with tall masts, and the story under the name in larger type.
- **Phone (390px):** a portrait box that fills the screen. Banners are 16px or more, only the chosen tree shows its leaves, and the shelf holds just the miniatures.
- A low window, such as a phone on its side, scrolls down to the mat.

Every scene is worked out for the real size of its opening, so nothing is stretched or cropped to fit.

## How it works

- `cut.js` is the scissors: corners in, a slightly unsteady outline out. `scenes.js` lays out the six scenes as lists of sheets, each with a place in depth, and works out what has to move aside for a chosen one.
- `Box.jsx` stands the sheets in a real CSS 3D box with four walls, so the depth, the shifting and the hiding all come from one turn about a line just behind the back sheet. The front moves about six times as far as the back.
- `useShelf.js` keeps one number, the place of the eye along the shelf, and places everything from it.
- `model.js` reads the résumé and works out how much light each sheet gets.

With **reduced motion** nothing turns or slides: the arrows and a swipe cut from box to box. With **scripts off** the boxes are flat pictures one below the other with all their text beneath. For a résumé written mainly in a right-to-left script the shelf runs from the right and the scenes are turned over. A name in a script other than Latin is printed on the mat instead of cut through it.

## Not done yet

- The headings of the boxes and the tags in the first one ("Why I do this", "Earlier") are in English whatever the language of the résumé.
- Chinese, Japanese and Korean text is set in the visitor's own system font. Noto Sans for those scripts would add several megabytes.
- Cut lettering is drawn: a gradient and an inner shadow stand for the hole. The lamp does not shift behind it when the box turns.
