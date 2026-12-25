# Dungeon Map

A dungeon drawn by hand on a creased sheet of graph paper. Only the entrance is in ink; the rest is pencil. The visitor walks a red marker down the corridors, and each chamber is inked in and described in the key as the marker arrives. Full brief: [105-dungeon-map](../../briefs/105-dungeon-map.md).

## What it shows

| Chamber | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Entrance | `basics.name`, `label` and the first sentence of `summary` on the map; the place, all of `summary` and `extras.why` in the key | always drawn |
| The library | `education`, a lectern each (five at most; the key has them all) | there is none |
| The workshop | `skills`, a rack for each group with a tool for each keyword (twelve racks at most); `extras.how` in the key | there are no skills (`how` then goes to the entrance) |
| One chamber to a job, newest first | `work` | there are no jobs |
| Side rooms off a job, each with one drawn object | `projects`, up to three to a job | there are none |
| The long gallery | projects that belong to no job, and those past a job's three | every project has a side room |
| The old cellars | the oldest jobs, when the sheet would hold more than twenty chambers | twenty chambers are enough |
| The well court | `extras.outside`, or the `interests` when it is empty | both are empty |
| A side room off the court | `extras.sideProject` | there is none |
| The far gate and its signpost | an arm for each of `email`, `url` and `profiles` (five at most; the key has them all), then `extras.next` | all are empty |

`basics.image` is not used.

## What is worked out, and how

- **The plan** comes from the résumé by a fixed rule, and is always the same for the same person. The corridor takes each chamber to the nearest free place, above or below it. When a row is full it doubles back and the sheet grows downward. The plan is centred on a sheet of 48 by 36 squares or more.
- **Which job a project belongs to.** The job whose text names the project (or that the project names), else the job its dates overlap most. A project with neither stands in the gallery.
- **Size.** A job's chamber is three to six squares across, by the number of words there are about it. A long name widens the entrance to twelve squares, then breaks over lines, and only then gets smaller.
- **Furniture and objects are only drawing.** Tables, shelves and the object in a side room (lantern, globe, hourglass, jug and so on, in turn) say nothing about the person.
- **Long entries** in the key fold after 120 words, with "Read on".

## Getting about

| | |
| :--- | :--- |
| Arrow keys | One square at a time; hold to keep walking. |
| Click or tap the map | The marker walks to that square, or into that chamber, along the corridors. |
| A row of the key, "Walk on to" | The marker walks to the chamber. Press again on the way and it goes straight there. |
| Number keys | Straight to the chamber with that number. Two figures typed close together make one number. |
| Drag or wheel on the map | Look around. The view returns to the marker with its next step. |
| Whole sheet, or <kbd>M</kbd> | The whole plan at once. <kbd>Esc</kbd> goes back. |
| Phone and tablet | A pad of four 56px keys, as well as tapping. |

A chamber that is walked through on the way to another is inked, but its entry opens only when the marker stops there or is walked in with the arrows. "Walk on to" offers the next one not read.

Every stroke moves at 400 pixels a second. Walls are drawn by two pens that start at the door and meet, and hatching by several at once, so that a room is finished in about three seconds.

With reduced motion the marker is placed where it is going and rooms appear inked. Without scripts, the page is the finished drawing with the whole key under it.

## Widths

- **Desktop (1280px):** the sheet on the left, the key in the right margin, the open entry unfolding inside the list.
- **Tablet (820px):** the sheet above; below it the key as an index, with the open entry on a page beside it, and the pad in the corner.
- **Phone (390px):** the map takes the top 55 percent, then the key, then the pad within reach of the thumb. Squares are smaller so that the entrance fits.

For right-to-left scripts the plan is mirrored: the entrance on the right and the key on the left.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `skills`, `work`, `projects`, `outside`, `contact` | Which parts are used. Remove one and the plan is drawn without its rooms. `about` is the summary, `why`, `how` and `next`; the entrance itself always stays. |
| `names` | a name for each of `entrance`, `library`, `workshop`, `gallery`, `cellars`, `court`, `gate` | What the chambers are called, on the map and in the key. |
| `seed` | any text, or `""` | Another plan for the same person. Empty: the plan comes from the name. |
| `colors.paper`, `grid`, `ink`, `pencil`, `marker`, `floor` | a hex colour, `#rgb` or `#rrggbb` | The sheet, its squares, ink and text, pencil, the marker and other reds, the floor wash. |

Fonts: Architects Daughter, Vollkorn and Cutive Mono, with Noto Sans (and its Arabic and Hebrew) for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- With one job the brief draws a gate as well. A résumé without any link and without `next` has nothing to put at the gate, so none is drawn.
- The page's own words ("Key", "Walk on to", "Side project") are in English whatever the résumé's language. The chambers can be renamed.
- Chinese, Japanese and Korean use the face on the visitor's own device.
