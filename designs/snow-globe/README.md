# Snow Globe

A glass globe on a turned wooden base, alone in a dim blue room. Inside stands a miniature, and a card tag tied to the base with string holds its words. Shake the globe and, when the snow sinks, another miniature stands there. Full brief: [187-snow-globe](../../briefs/187-snow-globe.md).

The globe, the base and the miniatures are drawn in code. The scenes are invented and show no real place.

## What a visitor does

- **Presses the glass and keeps pressing.** The globe lifts and rattles, and the snow whirls up until everything is white. After one second the line under the tag says "Now let go."
- **Lets go.** The air clears from the top down, so the new miniature appears roof first, and the tag has its words. A longer press puts more snow in the air and makes the clearing slower.
- **Moves while pressing.** The globe leans, the scene turns and the whirl follows.
- **Lets go too early** and only a few flakes are stirred.
- **Taps the glass while it settles** and the rest of the snow drops at once.
- **Presses a line on the tag** to read it. Its building, object or board lights up.

Nobody has to hold anything:

| | How |
| :--- | :--- |
| The next miniature | "Shake it for me", the right arrow key, or one tap of Space or Enter on the globe |
| The one before | The left arrow key |
| Straight to a chapter | The brass studs on the base |
| All the words at once | "Read as a list" |

A short press of the mouse or finger on the glass itself only stirs the snow, as the brief asks. The button beside it does the whole shake with one click.

## What it shows

| Miniature | Comes from | Left out when |
| :--- | :--- | :--- |
| The plaque | `basics.name` | never |
| A house with one lit window | `basics.label`, `location` and `summary` | all are empty |
| A garden gate standing open | `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty |
| A street, one building for each job | `work`. A lamp burns at the door of a job with a start date and no end date | there are no jobs |
| A workbench under an awning, one made object for each project | `projects`, then `extras.sideProject` | both are empty |
| A signpost, one numbered board for each group | `skills`. The numbers are the ones on the tag | there are none |
| A schoolhouse with a bell | `education` | there is none |
| A postbox under a lamp-post | `basics.email`, `url`, `profiles`, `location` | there are no links |

The street and the bench hold five, the signpost six. When there are more, the next shake moves along to the following ones and the tag says "Jobs 6–10 of 15". A chapter that is left out takes its stud with it, and with one chapter there are no studs. A résumé that is only a name keeps the house.

The shapes of the buildings and of the things on the bench are picked by their place in the list and by their name. They say nothing about the job or the project. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which chapters there are, and their order |
| `labels` | a name for any of the sections, such as `{ "work": "Jobs" }` | What a chapter is called |
| `hold` | 500 to 3000 | How long the press has to last, in milliseconds |
| `flakes.wide`, `flakes.phone` | 50 to 1200, 50 to 600 | How many flakes there are. The smaller number is for a small globe |
| `colors.room`, `snow`, `wood`, `brass`, `roof`, `pine` | a six-digit hex colour | The room and the words, the snow and the tag, the base, the plaque and studs, and the two strong colours in the miniatures. Pairs that would make words hard to read are ignored |

Values that are not valid are ignored.

Fonts: Young Serif and DM Sans (SIL Open Font License), loaded at build time and served from your own site. Letters they lack come from the visitor's own system fonts.

## Widths

- **Desktop (1280px):** the globe left of the middle, the tag to its right at up to 30rem. The buttons lie on the table and never move.
- **Tablet (820px, upright):** a large globe over a wide tag that lies on the table.
- **Phone (390px):** the globe in the upper half with 44px studs, the tag below it. A long text scrolls inside the tag.

The page is one screen. In a window lower than 600px it keeps that height and scrolls, except on a phone held sideways, which has a layout of its own.

## Other states

- **Reduced motion:** no whirl, no rattle and no falling flakes. The snow lies still and one scene fades into the next.
- **Nothing runs at rest.** Once the last flake has landed the drawing stops. It also stops in a hidden tab and off screen.
- **No flashing:** the white comes up over more than half a second and leaves from the top down.
- **Screen readers:** the globe is a button that says what is inside, and the tag is a live region.
- **Without scripts:** the globe is a still picture of the first miniature, and every chapter follows below it.
- **Right-to-left résumés:** the tag hangs on the left and the street is read from the right.

## How it is built

`solids.js` is a small modelling kit: boxes, roofs, turned shapes and trees that become flat, shaded polygons. The same polygons are painted on the canvas and written as SVG for the picture that needs no script. `scenes.js` builds the miniatures with it, `snow.js` runs the flakes, the white-out and the movement of the globe, and `model.js` turns the résumé into stops.

## Not done yet

- The headings, the hints and the button are in English whatever language the résumé is in. `labels` can change the chapter names.
- Flakes come to rest on roofs using simple rectangles, so near a gable one can stop a little above or below the slope.
