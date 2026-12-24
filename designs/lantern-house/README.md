# Lantern House

One night in a dark house. The pointer is a lamp that warms whatever it passes, and each chapter is a room that lights as you reach it. Full brief: [006-lantern-house](../../briefs/006-lantern-house.md).

## What a visitor does

- **Watches the lamp cross the name.** It takes about three seconds, longer for a long name, and the letters throw shadows through the fog as it passes. It runs in the reading direction of the name.
- **Moves the lamp.** Headings catch the light, objects on shelves open, furniture shows in rooms not reached yet, stars reach for each other.
- **Holds it still.** The words beside it brighten, the flame sinks, the moth settles, and a remark comes up in the margin. It says something else the next time.
- **Lets go of it.** The lamp drifts off to wait beside the next thing worth reading. On a phone it follows a finger, and otherwise rides at the reading line.
- **Walks through the rooms.** A column of small windows down the side goes straight to each room. The names come up when the lamp passes, or on hover and keyboard focus.
- **Turns the lights on**, with the button at the top, to read everything at full brightness.

## What it shows

| Room | Comes from | Not built when |
| :--- | :--- | :--- |
| The name, by first light | `basics.name`, `label`, `location`, the opening of `basics.summary` | always there |
| The hall | `extras.why`, the rest of `basics.summary` | both are empty |
| The first room | `education` | it is empty |
| The house (one job: the cottage) | `work`, oldest by the front door, newest under the roof | it is empty |
| The study | `projects`, `extras.how`, `extras.sideProject` | all are empty |
| The attic window | `skills`, one pane for each group, one star for each keyword | it is empty |
| The fireside | `extras.outside`, `interests` | both are empty |
| The porch | `basics.email`, `url`, `profiles`, `extras.next` | all are empty |

The house is drawn to fit: two rooms to a floor and up to five floors. Beyond ten jobs, the earliest share a cellar as a list. A room's furniture comes from the `rooms` setting, then from words in the job title, then in rotation; two rooms in a row are kept different unless the setting asks for it. Nine projects stand on shelves, each with an object picked from its name, and the rest are listed in a drawer.

The remarks in the margin are about the house, never about the person, and nothing is said only there.

## Three widths

| | Desktop | Tablet, held upright | Phone |
| :--- | :--- | :--- | :--- |
| Pictures of rooms | beside the words | under the words, as wide as the page | under the words |
| The house | cross-section, two rooms to a floor | the same, at reading height | a tower one room wide |
| Shelves and window panes | three across | two across, an odd one takes the full width | one |
| Side column of windows | yes | yes | no |
| The lamp | the pointer | a finger, or the reading line | a finger, or the reading line |

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"dark"` or `"lit"` | Whether the page opens by lamplight or with the lights on. The visitor can switch. |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `outside`, `contact` | Which rooms are built. Their order is the order of the house and does not change. The name is always shown. |
| `rooms` | employer name to `desk`, `counter`, `workbench`, `table`, `easel` or `sink`, as in `{ "Fernbank Studio": "easel" }` | The furniture in that job's room. |
| `remarks` | `true` or `false` | Whether there are remarks in the margin. |
| `colors.ember` | a six-digit hex colour | The flame, the light it throws in the fog, links and focus ring. |
| `colors.lamp` | a six-digit hex colour | Lit surfaces and the warm lines of the drawings. |

Fonts: IM Fell Double Pica for names and titles, Alegreya Sans for reading, and Noto Serif faces for Greek, Cyrillic, Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site.

## When something is missing

The page is sent fully lit and goes dark only after the fog has drawn its first picture. Without scripts or WebGL it stays lit. With reduced motion every room is lit, the fog is still and the lamp only moves with the pointer. Keyboard focus carries the lamp.

## Not done yet

- Chinese, Japanese and Korean text uses the serif face already on the visitor's device. The Noto Serif faces for these scripts come in about a hundred files each, too many to add to every copy of this design.
- The brief lets a job carry a tag for its furniture. The résumé format has no such field, so the tag is the `rooms` setting.
- Room names, remarks and the few labels are in English for every résumé.
- The side column of windows is not shown on phones, where the page is walked by scrolling.
