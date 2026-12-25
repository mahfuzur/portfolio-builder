# Museum Floorplan

The leaflet handed out at a museum door, unfolded flat: a floor plan with numbered stops, a wall label and an audio guide. The rooms hold a working life, and the numbers in them are the things worth pausing at. Full brief: [144-museum-floorplan](../../briefs/144-museum-floorplan.md).

It is no real museum. The building is worked out from the résumé, so every person gets a different one, and the same person always gets the same one.

## What a visitor does

- **Picks a number**, on the plan, in the list of rooms, or on the handset. The view goes down into the building, travels through the doorways to that room and squares itself up. A dotted line stays behind to show the way it came.
- **Reads, or listens.** The label comes up a line at a time at speaking pace. Pause it, go on, or show the whole label at once. With the voice switched on, the browser reads it aloud and the lines follow the voice.
- **Goes round.** The stops are numbered in the order a visitor would walk them, so *next* is a tour of the whole building.

| Keys | What they do |
| :--- | :--- |
| `0` to `9` | Key in a stop. `0` is the information desk. A number that could still become longer waits a moment, or for `Enter`. |
| Arrows | The next or the previous stop |
| Space | Pause, go on, or read again |
| `Esc` | Back to the whole plan |
| Tab, `Enter` | Walk the numbers on the plan; the view brings each one into sight |

A press on the floor of a room goes to its first stop. The plan can be dragged and pinched, but nothing needs it.

## What it shows

| In the building | Comes from | Not built when |
| :--- | :--- | :--- |
| Title and the line under it | `basics.name`, `label`, `location` | the line: both are empty |
| The sentence beside the entrance | the first sentence of `basics.summary`, up to 170 characters | it is empty or longer |
| Entrance hall, from stop 1 | `basics.summary`, then `extras.why`, then `extras.how` | always there |
| Permanent galleries, a room to a job, newest by the entrance | `work`: one stop for the job, one for each of its `highlights` | there are no jobs |
| Exhibitions wing | `projects`, a room each, and `extras.sideProject`. The small frames without a number are the project's `highlights`, up to four | both are empty |
| "In preparation", a hatched room | `extras.next` | it is empty |
| Study collection, a case to a skill group, a small square in it for each keyword | `skills` | there are none |
| Founders' room, at the oldest end | `education` | there is none |
| Forecourt, in front of the door | `extras.outside`, or the `interests` when it is empty | both are empty |
| Information desk, marked **i** | `basics.email`, `url`, `profiles` | all are empty |

`basics.image` is not used. A room has six stops at most; when there is more to show, the last one lists the rest. Trees, benches and stairs are furniture and stand for nothing.

## What is worked out, and how

- **Which gallery an exhibition opens off.** The job whose text names the project (or that the project names), or else the job its dates overlap most. A project with neither, and the side project, opens off the wing's own passage beside the entrance hall. Nothing is guessed.
- **The shape.** Galleries run along the front and back with the exhibitions between them, or in one row for a short career; every split is tried and the one nearest a good proportion is built. A room is as wide as its stops and exhibitions need, plus a share of what is left over, so size says nothing about years.
- **Levels.** Eight galleries to a level. More make more levels, joined by a stair, with a switch over the plan.
- **Long texts.** A label holds eighty words; *Read on* brings the rest. A list of what is left in a room can be longer.
- **Names** over 24 characters are shortened on the plan and whole on the label. A name that would run into a number at the current size is left off the plan until the view is closer.
- **Right-to-left scripts** turn the building round: the entrance is at the right and the label at the left.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `outside`, `next`, `contact` | Which parts are built. Leave one out to hide it. The order does not matter. |
| `wordsPerMinute` | 60 to 600 | How fast a label comes up without the voice |
| `voice` | `true` or `false` | Whether the voice is offered. It is always off until a visitor asks for it. |
| `colors.paper`, `ink`, `galleries`, `exhibitions`, `stop`, `here` | a hex colour | The sheet, the walls and lettering, the two tints, the numbered stops, and the "you are here" dot |

Fonts: Forum and Spectral (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the leaflet on the left, the label and the handset in a column on the right.
- **Tablet (820px):** the leaflet above; the label and a larger handset side by side below it.
- **Phone (390px):** the plan in the top half, drawn square to the screen, with the title under it. The label takes the bottom half and the keypad opens from a button. A phone on its side has the two next to each other.

Over the whole plan a number is smaller than a fingertip on a phone and a tablet. The list of rooms beside it has every stop at 44px, a press anywhere in a room works too, and the numbers grow to 44px once the view is in a room.

## Without scripts, and with less motion

Without scripts the page is the plan with every label printed under it, and the numbers are links to them. The same list is what a printer gets. With reduced motion the view cuts from room to room and labels are complete at once.

## Not done yet

- The stops are links, not buttons as the brief has it, so that they work without scripts.
- The words the design adds ("Entrance hall", "Next") are English for every résumé.
- The voice is the browser's own. It is the default one for the page's language, whatever language the résumé is in.
