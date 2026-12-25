# Lighthouse Floors

A lighthouse with one wall lifted away. A spiral stair joins a stack of round rooms, each one a full screen, and the lower the floor, the earlier the time. Full brief: [106-lighthouse-floors](../../briefs/106-lighthouse-floors.md).

## What a visitor does

- **Stands at the foot at low tide:** a red door, a brass plate with the name, and one sentence chalked on a slate.
- **Climbs.** The up arrow key, the arrow button, a brass plaque or a swipe up takes the view one flight up, and it stops dead level with the next floor. The rail goes by and the sea in every window drops one step. The hour changes too, from pale morning at the door to night at the lamp.
- **Picks things up.** A crate, a frame, a tool chest, a rolled chart or a dial opens, and the notice on the wall says what is in it. A chart also unrolls on the table, with a coast drawn from the letters of the project's name.
- **Arrives at the top,** where the walls slide away and there is sky all round.
- **Lights the lamp** with the brass lever. The beam goes round once, then rests on one boat after another, and each boat is a link. It stays lit: back downstairs it is night, the rooms are dim, and the beam passes every window.

| Keys | What they do |
| :--- | :--- |
| Up, Page Up / Down, Page Down | one floor up / down |
| Home / End | the foot / the lamp |
| Tab, Enter | walk the things in a room and open one |

A mouse wheel or trackpad also climbs, one floor at a time, onward being up. A notice too long for its paper scrolls inside it.

## What it shows

| Floor | Comes from | Not there when |
| :--- | :--- | :--- |
| Foot of the tower | `basics.name`, `label`, `location`, the first sentence of `summary` | always there; no slate without a summary |
| Store room, a crate for each | `education` | it is empty |
| Living room, words in frames | `basics.summary`, `extras.why`, `extras.how`, `extras.outside` with `interests` | all are empty |
| Workroom, a tool chest for each | `work` | it is empty |
| Chart room, a rolled chart for each | `projects`, then `extras.sideProject` | both are empty |
| Watch room, a dial for each group | `skills`; the marks on a dial are its keywords | it is empty |
| Lamp room | `basics.email`, `url`, `profiles` as boats, `extras.next` on the notice | always there |

- **Many jobs** take more floors, five chests to each, labelled by their years, the earliest lowest. Crates, charts and dials do the same at six to a floor.
- **Skills without keywords** share one dial.
- **The first six links** get a boat. All of them are listed on the notice.
- **A long name** makes a taller plate. A long job title shrinks to fit its chest and is given whole on the notice.
- **A name in a right-to-left script** mirrors the tower: the stair winds the other way, and the plaques and notices change sides.

`basics.image` is not used: the frames hold words.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `education`, `about`, `experience`, `projects`, `skills`, `contact` | Which rooms are built. Their order is the order of the tower and does not change. Without `about` the slate at the foot goes too; without `contact` the lamp room has no boats. |
| `lamp` | `"unlit"` or `"lit"` | Whether the lamp is already burning when the visitor arrives. |
| `notes` | `true` or `false` | The handwritten hints. |
| `colors.signal` | a six-digit hex colour | The door, the stair rail, the current plaque and the focus ring. Links on the notices use a deeper shade of it, so keep it strong: a pale colour makes them faint. |
| `colors.brass` | a six-digit hex colour | The plate, plaques, dials and lamp. Keep it pale enough for dark lettering. |
| `walls.store`, `.living`, `.work`, `.chart`, `.watch` | a six-digit hex colour | The wall of each room. Keep `watch` dark and the others light: room names are painted to suit. |

Fonts: Bitter for the brass and room names, Atkinson Hyperlegible for reading, Caveat for the chalk and the hints, and Noto Sans faces for Greek, Cyrillic, Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (from 1001px):** the room takes two thirds and the notice a third, with plaques down the edge. The far corner is furnished.
- **Tablet:** the room is above and its notice is pinned to the stone of the floor below. Plaques stay at the edge.
- **Phone:** the same order, with the plaques and both arrows in a bar along the bottom. Frames show their titles only, and chests drop their years; the notice has both.

## When something is missing

With reduced motion the floors change without sliding and the lamp is lit but still. Without scripts the floors are an ordinary page, foot first, with every notice written out and the plaques as links.

## Files

`model.js` turns the résumé into floors. `paint.js` is the brush. `tower.jsx` draws the walls, stair, windows and sea, `foot.jsx` the first screen, `rooms.jsx` the five rooms, `lamp.jsx` the lamp and the boats. `index.jsx` moves the view.

## Not done yet

- Room names, hints and small labels are in English for every résumé.
- Chinese, Japanese and Korean text uses the visitor's own typeface. Their Noto faces come in about a hundred files each, too many to add to every site.
- The rooms are drawn with flat shapes and seeded brush strokes, not a scanned paint texture.
