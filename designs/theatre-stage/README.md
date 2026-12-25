# Theatre Stage

A seat in the stalls. Ahead is a gilt proscenium with red curtains, above it a lit surtitle board, and in the corner the printed programme. The right arrow raises the curtain; a follow spot then swings from one thing to the next, and the board shows the words that belong to whatever it has found. Full brief: [113-theatre-stage](../../briefs/113-theatre-stage.md).

The theatre, the programme and all the scenery are invented and painted in code. No person is ever shown.

## What it shows

| Résumé | On stage | Hidden when |
| :--- | :--- | :--- |
| `basics.name`, `label`, `location` | A placard before the curtain, the board and the programme cover | the name is always there |
| `education` | A prologue before the closed curtain, one placard each | empty |
| `basics.summary` | Act: a single chair on a bare stage | see below |
| `extras.why`, `how`, `outside`, `next` | The rest of that stage: the lamp left burning, a ladder, a coat stand, a flat not yet painted | each when empty; the act when all five are |
| `work` | Act: a placard for each job. One job gets a full set, two to five a painted flat each, six to twelve a house each in a painted street | empty |
| `work` after the twelfth | "Earlier engagements" in the programme | there are no more |
| `projects`, `extras.sideProject` | Act: a prop each on a long table, the side project on a small table of its own | empty |
| `skills` | The cast list in the programme | empty |
| `interests` | "In the interval" in the programme | empty |
| `basics.email`, `url`, `profiles` | The curtain call: a stage door with the first four links. All of them are in the programme | empty |

Acts that are missing are cut and the rest renumbered. Which scene a flat shows and which prop a project gets follow only from its place in the list.

## Moving about

| Key | Does | Without a keyboard |
| :--- | :--- | :--- |
| Right, Left | The next or previous thing under the spot | The brass buttons beside the footlights, a swipe, or a press on anything on stage |
| Down | More text on the board, or puts the programme away | Press the board; press the programme's top edge |
| Up | Opens the programme | Press its top edge |
| Home, End | The beginning and the curtain call | The act list in the programme |

For a résumé written in a right-to-left script everything is mirrored: Left goes on, the lamp hangs on the other side, and the programme is bound on its right edge.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `education`, `about`, `work`, `projects`, `skills`, `contact` | What is in the show. The order given for `about`, `work` and `projects` is the order of the acts; the prologue always comes first and the curtain call last. |
| `order` | `"newest"` or `"oldest"` | Which job, project or course comes first within its act. |
| `colors.house` | a six-digit hex colour, as are the others | The dark of the auditorium. Keep it dark. |
| `colors.curtain` | | Curtain, pelmet, tablecloth and seats. |
| `colors.gilt` | | Arch, fringe, board frame and buttons. |
| `colors.spot` | | The light. |
| `colors.scenery` | | The main paint of the scenery; the other paints lean towards it. |
| `colors.paper` | | The programme. The ink changes to suit. |

Fonts: Abril Fatface and Cormorant Garamond (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the arch in the middle, the programme held up at the lower left until the show starts, then lowered to its top edge. Opened, it is a spread of two pages.
- **Tablet (820px):** the stage takes the upper two thirds and the programme lies open below it, so the acts are always in reach.
- **Phone (390px):** the stage fills the width, the programme is a sheet at the foot, and the scenery slides along so that the thing in the light is always whole.

## Without motion, scripts or graphics

With reduced motion the curtain is already up, the spot jumps and scenes change at once. Without scripts, or if they have not arrived after seven seconds, the whole programme is shown as one printed page; the same page comes out of a printer.

## Choices worth knowing

- The brief has the curtain rise by itself at the end of the opening, and also wait for the right arrow. It waits here, because the prologue is played before the closed curtain.
- The brief gives the "About" act a chair and nothing else. The chair stands alone when there is only a summary; the optional `extras` each add one ordinary piece of backstage furniture.

## Not done yet

- The page's own words ("Tonight", "Act I", "Stage door") are English only.
- Abril Fatface has Latin letters only. Placards in other scripts use the visitor's own font.
- On a very low window, such as a phone on its side, placards leave out the employer; the board still names it.
