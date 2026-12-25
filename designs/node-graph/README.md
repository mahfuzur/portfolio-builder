# Node Graph

A career drawn as its connections. The person is a dark disc in the middle of a dotted plane; employers and places of study are squares, projects are diamonds, and skills are dots tied to whatever used them. The web hangs on springs. Take hold of any node and what goes with it comes along on taut, dark lines; let go and it swings back. Click a node and a reading card opens at the edge, hung from that node by a line of its own. Full brief: [086-node-graph](../../briefs/086-node-graph.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Dark disc: name and one sentence | `basics.name`; the first sentence of `basics.summary`, or `basics.label` when that is missing or long | the sentence, when both are empty |
| Round links on the rim of the disc (seven at most), and the foot of every card (all) | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| The card of the disc | `basics.label`, `location`, `summary`, `extras.why`, `how`, `outside`, `next`, `interests` | each on its own |
| Indigo squares, larger for more years | `work` | there are no jobs |
| Dashed squares | `education` | there is none |
| Orange diamonds | `projects` | there are none |
| Dashed diamond | `extras.sideProject` | it is empty |
| Green dots, larger for more uses | `skills` (each keyword, or the group's name when it has none) | there are none |
| Pale dots with a green ring | `projects[].keywords` that are not in `skills` | there are none |
| Dates on the lines | `startDate`, `endDate` | there are none, or their line has no clear spot; the card has them too |

`basics.image` is not used: the design has no photographs.

## How links are made

Nothing is guessed from general knowledge. A line means one of these:

- **A skill and a job or project:** the skill is one of the project's `keywords`, its name is written in their text, or `ties` says so. A skill with none of these is linked to the person.
- **A project and a job:** `belongs` says so, one names the other in its text, or the project's dates fall inside exactly one job. The card marks the last case "same years". Otherwise the project hangs from the person.
- "Waterfront" and "Waterfronts" count as one, and "Drainage" counts as "Grading and drainage". Names of three letters or fewer ("Go", "R") must match their capitals.

## Using it

- **Pull** a node to see what it is tied to. **Double-click** (or double-tap, or press `P`) to pin it. With two or more pinned, what they share is lit and named in the caption.
- **Click** a node to read it. The card lists everything linked to it; each line goes there.
- **Drag** the plane to pan, wheel or pinch to scale. **Fit** shows everything.
- The key at the top lights one kind at a time (tablet and desktop).
- **Outline** lists every node as text.
- **Keyboard:** Tab goes through the nodes in story order, arrow keys follow links, Shift and an arrow pans, Enter opens, `P` pins, `+` `-` and `0` scale and fit, Escape closes.

Above `maxNodes`, the least connected skills of each area wait behind one "more" dot, which unfolds when clicked.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `work`, `projects`, `education`, `skills`, `topics`, `side` | Which kinds of node there are. |
| `ties` | `{ "Skill": ["Employer, project or school", ...] }` | Extra links for a skill, by name. Names that match nothing are ignored. The ones here belong to the sample résumé: replace them with your own. |
| `belongs` | `{ "Project": "Employer or school" }` | Where a project hangs. A name that matches nothing hangs it from the person. |
| `maxNodes` | a number, 10 or more | How many nodes are drawn before skills are gathered. |
| `burst` | `true`, `false` | Whether the web bursts out of the disc when the page opens. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | The side of the card. `auto` puts it on the left when the name or summary is in a right-to-left script. |
| `colors` | `ground`, `ink`, `work`, `project`, `skill`, `link` | Hex colours. Anything else is ignored. |

Fonts: DM Sans and DM Mono, with Noto Sans (also Arabic and Hebrew) for letters they lack. All SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the web takes the shape of the window, the card stands at the right edge, and the web moves over to make room.
- **Tablet (820px):** the web grows upright. The card is a sheet across the foot, with the story on one side and the links on the other.
- **Phone (390px):** the web is as wide as the screen and taller than it, so its words stay readable and the visitor travels up and down it. The tools are a dock across the foot and the card is a sheet over them.

## How it works

`layout.js` works out the shape at rest once, off screen, from springs, repulsion and a pull to the centre. It also keeps labels off each other and lines off labels, and takes the best of several starts. `web.js` then runs the live springs around that shape, so a disturbed web comes back to it. The simulation sleeps when still. Nodes are real buttons; only the lines are on a canvas.

With reduced motion the web is there at once, and a dragged node stays where it is put. Without scripts, or if they fail to start, the outline is the page. It is also what is printed.

## Not done yet

- The brief lists skills only as green dots. Project keywords that are not in `skills` are drawn as pale dots called topics, so they are not presented as skills.
- Above about fifty nodes the opening view is small; scaling in is needed to read it comfortably.
- Moving the web back to rest relies on a pull towards the solved shape, so the web returns to one arrangement and does not find new ones by itself.
- Chinese, Japanese, Korean and other scripts outside the fonts above use a sans-serif from the visitor's device.
- The design's own words are English.
