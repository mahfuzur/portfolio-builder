# Old Atlas

A hand-coloured sea chart in brown ink, larger than the screen. The visitor drags it, and a dotted course is inked behind a ship from the home port to every place the person has worked. Full brief: [042-old-atlas](../../briefs/042-old-atlas.md).

## What it shows

| On the chart | Comes from | Not drawn when |
| :--- | :--- | :--- |
| Cartouche: name, title, one sentence | `basics.name`, `basics.label`, the first sentence of `basics.summary` (if it is 170 characters or shorter) | the title or the sentence is empty |
| A Note to the Reader | the rest of `basics.summary`, then `extras.why` | both are empty |
| Home port, with the flag | `education`, all of it in one note. The name is the earliest school's, else `basics.location.city`, else "Home Port" | always drawn: the course starts here |
| Ports of call, one island each, joined by the course | `work`, oldest first. Each leg carries that job's years | there are no jobs |
| Lights, on the coast of the port they belong to | `projects` | there are none |
| The Explanation, the chart's key | the signs in use, and `skills` with one symbol a group | the section is switched off |
| The compass rose's note, Sailing Directions | `extras.how` | it is empty (the rose stays) |
| The whale's note, In Fair Weather | `extras.outside`, and the names of `interests` | both are empty (the whale stays) |
| Waters lettered in open sea | names of `interests`, up to six, where there is room | there are none |
| A small islet with its own name | `extras.sideProject` | there is none |
| Parts Unknown, a coast in dashes | `extras.next` | it is empty |
| Correspondence, in the bottom border beside the scale | `basics.email`, `basics.url`, `basics.profiles` | there are none |

`basics.image` and `interests[].keywords` are not used.

## What is worked out, and how

- **The coasts are invented.** They are drawn from the person's name and the names on the résumé, so the same résumé always gets the same islands, and another one gets others.
- **Island size.** An island's area stands for the years spent there; a current job is counted to today by the visitor's clock. The smallest islands are kept big enough for a town. The scale in the bottom border gives the breadth in years. If no dates tell the islands apart they are one size, and the scale and the line about it in the key are left out.
- **Which port a light belongs to.** The job whose text names the project (or that the project names), else the job its dates overlap most. A project with neither stands on a rock of its own, off the course.
- **Skill signs at a port** are set only when the job's own words, or those of its projects, contain the skill's name or one of its keywords.
- **Notes** hold about 70 words. A longer text goes on overleaf ("Turn the leaf").

## Finding the way

| | |
| :--- | :--- |
| Mouse, finger | Drag. The ship makes for the nearest point of the course and lays the dots; a port's name is lettered in when it arrives, and its note opens as the port nears the middle of the view. Click an island, a light, the whale or the rose to go to it. The wheel or two fingers on a trackpad move the chart too. |
| Keyboard | Arrow keys move the chart. The Voyages list is a real ordered list of buttons, each followed by its note. <kbd>Esc</kbd> closes a note. |
| Set sail / Next port | Sails the next leg. After the last port it leads to Parts Unknown, then home. |
| Whole chart | Shows the whole sheet with everything inked so far. |

Ink stays once it is laid. With reduced motion the whole course is inked from the start and the view jumps from place to place. With scripts off, or until the chart can be drawn, the page is a plain itinerary with every note in full.

## Widths

The chart is laid out again for each size.

- **Desktop (1280px):** the Voyages margin stands beside the chart; notes open next to their port with a pointing hand.
- **Tablet (820px):** the chart takes the full width, with the margin along the foot in three columns. Notes still open beside the port.
- **Phone (390px):** the chart fills the screen, notes rise from the bottom edge, and three buttons below hold the list, the next port and the whole chart. The sheet is taller than it is wide, with the framed texts down one side.

When the name is in a right-to-left script the chart is mirrored: cartouche top right, margin on the left, headings of notes to the right.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `reader`, `ports`, `lights`, `explanation`, `directions`, `weather`, `islet`, `beyond`, `imprint` | What is on the chart. Remove one to leave it off. The order is fixed. The cartouche and the home port always stay. |
| `rhumbs` | `true` or `false` | The straight lines thrown by the compass rose. |
| `colors.paper`, `ink`, `sea`, `land`, `route`, `border` | a hex colour, `#rgb` or `#rrggbb` | Paper, ink and lettering, the wash along the coasts, the land, the course and other reds, and the green of the border. |

Fonts: IM Fell English and IM Fell English SC, with Noto Serif, Noto Naskh Arabic and Noto Serif Hebrew, Devanagari and Bengali for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- **No real coastline.** The brief asks for one when three or more jobs have coordinates. A résumé here has no place for coordinates, so every chart is the invented archipelago the brief gives for the other case.
- The chart's own words ("Voyages", "Next port", "A Note to the Reader") are in English whatever the résumé's language.
- Chinese, Japanese and Korean use the face on the visitor's own device.
- A port's name too long for two lines at a readable size is cut short on the chart. It is whole in the list and the note.
- On a phone held sideways a long note covers much of the chart.
