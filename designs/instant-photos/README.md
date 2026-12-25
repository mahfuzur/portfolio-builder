# Instant Photos

A kitchen table from above, pale laminate with a coffee ring and a stub of pencil, and across it a scatter of white-bordered instant prints. The one on top shows an open window and carries the person's name in felt-tip. Every other print is a job, a project, a school or a moment, and all of them can be flicked, stacked and turned over to read what is written on the back. Full brief: [123-instant-photos](../../briefs/123-instant-photos.md).

The pictures are drawn in code. They show kinds of place (a pier, a bakery shelf, a platform, a desk by a window), never a real one, and no people. The print shape is plain and belongs to no maker.

## What it shows

| On the table | Comes from | Not there when |
| :--- | :--- | :--- |
| The window, on top | Front: `basics.name` and the first sentence of `basics.summary` (or `basics.label`, or the current job). Back: `basics.label`, `basics.location` and the whole `summary` | always there |
| Moments: "Why I do this", "How I work", "Off the clock", "What's next" | `extras.why`, `how`, `outside` with `interests`, `next` | that text is empty |
| A square print for each job | `work`: the role on the border, the employer and years under it; summary and highlights on the back | there are no jobs |
| Taller, narrower prints | `projects` and `extras.sideProject`; description, highlights, keywords and link on the back | there are neither |
| Yellowed prints with a scalloped border | `education` | there is none |
| Strips of masking tape | `skills`, one strip for each group. More than nine words fold under "+4 more" | there are none |
| The envelope | `basics.email`, `basics.url`, `basics.profiles` | there are none |

**Paper clips.** A project is clipped behind the job whose own text names it, or else behind the only job whose years take it in. Two fit behind one job (one on a phone); others lie beside it. A project that fits no job lies loose.

**Pictures.** A scene is picked by ordinary English words in the job or project ("bakery", "river", "software", "clinic"). A text without such words gets a plain scene, and scenes are not repeated while others are left. `basics.image`, when there is one, replaces the window, faded like the rest; if it does not load, the window is there.

**Many prints.** Fourteen lie on the table on a wide screen or a tablet, eight on a phone, some of every part. The rest wait in a squared-off pack in the corner; tap it and the top one is tossed on to the table.

## Using it

| | |
| :--- | :--- |
| Mouse, touch | Drag a print; let go while moving and it slides, spins and pushes its neighbours aside. Let go slowly and it stays where it is, on top of whatever is there. Hold it by a corner and it trails round behind the finger. Double-click, or double-tap, to turn it over; or press the corner that lifts once a print is on top. Double-click again, press "Put it back" or click elsewhere to put it down. |
| Phone | The table is about two screens tall. Drag bare laminate to move along it. |
| Keyboard | Tab goes from print to print in reading order and brings each to the top. Enter turns it, arrows push it (or scroll a long back), Escape puts it back, T tidies and scatters. |

**Tidy up** lays everything in rows by section, each print with its story written beside or below it, so all of it can be read without turning anything. **Scatter** throws it back. The tidy rows are also what shows without scripts and on paper.

With reduced motion the prints are simply there, and dragging has no slide or spin.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"scatter"` or `"tidy"` | How the page opens. |
| `deal` | `true` or `false` | Whether the prints are tossed on to the table when it opens. |
| `seed` | a number | Another number gives another scatter and other light in the pictures. |
| `photo` | `true` or `false` | Whether `basics.image` is used. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | What is on the table, and the order of the tidy rows. The name is always there; `about` holds its story and the moments. |
| `labels` | texts by key: `about`, `work`, `projects`, `skills`, `education`, `contact`, `why`, `how`, `outside`, `next`, `side`, `tidy`, `scatter`, `hint`, `hintTouch`, `turn`, `back`, `visit`, `more`, `less` | Replaces any words the design writes itself, for another language. |
| `colors.table`, `floor`, `border`, `ink`, `teal`, `orange` | a hex colour, `#rgb` or `#rrggbb` | The laminate, the floor, the print borders, the felt-tip and the button, and the two marker colours. The drawn pictures keep their own. |

Fonts: Permanent Marker (Apache License 2.0), Shadows Into Light Two and Mulish (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the whole table on one screen, tape along the far edge, the envelope at the corner. Tidy rows are two across, print beside story.
- **Tablet (820px):** an upright table with the name in the middle. Tidy rows are two across, story below print. Links are 44px high.
- **Phone (390px):** prints are 150px wide in two uneven columns under the name, then the tape and the envelope. Tidying makes one column.

With one job the table is laid with larger prints, close together. Names and texts in right-to-left scripts align right, and the tidy rows mirror.

## How it is made

`model.js` turns the résumé into prints, tape and an envelope. `scenes.js` draws the pictures, `lettering.js` fits captions to borders, `scatter.js` finds a scatter that leaves the captions readable, `physics.js` is the sliding and pushing, and `useTable.js` is the hand.

## Where it departs from the brief

- The brief has one print "half off the table's edge" and also says a print may overhang by a third. The second holds; at the opening one hangs over by about a sixth, so that its caption can still be read.
- A turned print goes back face up when it is put down.

## Not done yet

- Prints in the tidy rows cannot be dragged; scatter them first.
- Scenes are matched to English words only. In other languages they come from the plain ones.
- Scripts the two pens lack are set in the reader's own system face, which is rounded only where the system has one.
