# Film Noir

A black-and-white film in drawn scenes. It opens in a corridor at night, on an office door with a lit pane of frosted glass and the name lettered across it. Scrolling moves the light: a car goes by outside, its headlamps drag the shadow of a window blind over the set, and the typed card pinned there lights up from top to bottom. Each job is a case with a place of its own and an ending. Full brief: [108-film-noir](../../briefs/108-film-noir.md).

## What a visitor does

- **Scrolls.** Forward sends the beam across the scene and then into the next one; back sends it the other way. Stop, and the beam sways a little, as if the lamp hung on a wire.
- **Presses a drawer or an object** in the filing cabinet and the records room. The light goes to it and its card comes up.
- **Presses a scene number** at the edge, or on a phone the counter in the corner, which opens a list of the scenes.
- **Uses the keyboard.** Space, Page Down and the arrow keys go one title card or one item on, Shift with Space, Page Up and the opposite arrows go back, Home and End go to the ends. Tab brings the light to whatever holds the next link.
- **Unfolds a long card** with "Read the rest".

A scene can be linked to: `#scene-4`.

## What it shows

| Scene | Comes from | Left out when |
| :--- | :--- | :--- |
| The door | `basics.name` on the glass; the first paragraph of `basics.summary` as the narrator's cards, with `basics.label` and the place above. Without a summary: the label and place, or the newest job | never |
| The office | `education` as framed certificates; the rest of `basics.summary` and `extras.why` (and `extras.how` when there are no skills) | all are empty |
| Tools of the trade | `skills`, one tool with a label for each group; `extras.how` | there are no skills |
| A case for each job, newest first, eight at most | `work`: who asked, as what, when, what happened (`highlights`), how it ended (the end date, or "Still open"). `summary` is the narrator's line | there are no jobs |
| Older cases | every job after those, one drawer each | there are none |
| The records room | `projects`, then `extras.sideProject`: an object each on one long shelf | both are empty |
| Off the clock | `extras.outside`, `interests` | both are empty |
| The calling card | `basics.email`, `basics.url`, `basics.profiles`, `extras.next`: the same door from the inside, and a card pushed under it | never; with no links the card has the name only |

- **The narrator** speaks in the résumé's own words. A text is cut into cards of about 120 characters, at the end of a sentence where possible, and scrolling turns them over. A text too long for that goes on a typed card in full, and the narrator says one plain line instead. A job without a summary gets a line made of its name and years and nothing else.
- **Cases are numbered** in the order they were opened, so the oldest job is case 1. With no dates on a job, nothing is said about how it ended.
- **The eight places** (street corner, stairwell, platform, quay, lift lobby, rooftops, café, viaduct) are given out in that order. They are sets. They say nothing about where a job was, and neither do the tools and the objects on the shelf.
- **A long name** goes on two arcs, and only then gets smaller. Scripts whose letters join are set on straight lines, so that the letters stay joined.
- `basics.image` is not used: the narrator is only ever a shadow on a wall, the same outline for everyone.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `skills`, `work`, `projects`, `outside`, `contact` | Which parts are shown. The order is the film's own. Without `about` the door stays, with the label and place only. Without `contact` the last scene stays, with no links. |
| `cases` | a whole number from 1 to 8 | How many jobs get a scene of their own before the rest go into the cabinet. |
| `grain` | `true` or `false` | The moving film grain. |
| `brass` | a colour as `#rrggbb` | The one colour: the lit object in each scene, the current scene number, focus rings. Pick a light one, because black letters stand on it. |

Fonts: Bodoni Moda (title cards, the glass), Special Elite (typed cards), Oswald (credits, dates), with Amiri and Frank Ruhl Libre for Arabic and Hebrew, which are only fetched when needed. All under the SIL Open Font License, apart from Special Elite (Apache License 2.0). Chinese, Japanese and Korean use the visitor's own serif.

## Widths

- **Desktop (1280px):** the set fills the screen. Title card in the lower third, typed card pinned in the set, on alternate sides from case to case, scene numbers at the edge.
- **Tablet (820px):** the set takes the upper 72 percent and the narrator speaks from the black under it, in larger letters. The typed card stays pinned in the set. The cabinet is one drawer wide.
- **Phone (390px):** the set is cropped to 4:5 around its subject. The title card is under it, and when the narrator has finished the typed card slides up over both.

## How the light works

Each set is drawn once, fully lit, as SVG. Darkness is a layer over it with a hole in it, the shape of a slatted window or of a headlamp's cone, and scrolling moves the hole. Lamps, lit windows and the glass lie above the darkness; the nearest silhouettes lie above those. No text is ever under the darkness: every word has a plate of its own that dims by a fixed amount at most.

With reduced motion the sets are evenly lit, the scenes change by a cut and nothing sways, rains or flickers. Without scripts the scenes are stacked down the page, fully lit, with every card open.

For a right-to-left name the page is mirrored: the car passes the other way and the cards stand on the other side.

## Not done yet

- The narrator's connecting lines and the labels on the cards ("Who asked", "How it ended") are in English whatever the résumé's language.
- The brief lists "where" among the things the light picks out. The résumé does not say where a job was, so the card gives the position there instead.
