# Island Realm

A small island in a calm sea, seen from above, with the person's name on a cream card beside it. Scroll, and a figure in a bright coat sets off along the footpath while the camera comes down to stand at each place in turn. It is early morning at the cottage, noon at the harbour, dusk at the lighthouse and night at the gate. Full brief: [004-island-realm](../../briefs/004-island-realm.md).

## Getting around

- Scroll, or use the left and right arrow keys, to walk from place to place.
- Click any building on the island, any dot on the small map or any name in its list. The figure walks there along the path, past the places in between.
- Tab through the map's list and the walker follows the focus.
- Drag the island to look around. Point at a building to see its name.

## On each screen

- **Desktop:** the island fills the window and the card stands at the left or right, clear of the map in the corner.
- **Tablet, held upright:** the island fills the space above a wide, low card. The camera measures each card and stands as close as the room above it allows. Titles sit beside their text. The map stays in view in the corner; tap it to open a larger one with dots and names big enough to tap.
- **Phone:** the island takes the top half and the card the bottom. The map folds into a button.

## What it shows

Places are visited in this order. A part with nothing in it has no place, and the path runs past.

| Place | Comes from | When there is nothing to show |
| :--- | :--- | :--- |
| The island | `basics.name`, `label`, `location`, first sentence of `summary` | always there |
| Cottage | `extras.why`, the rest of `summary` | trees grow there instead |
| Desk under the tree | `education`; the stack of books grows with the number of schools | trees |
| Up to five buildings on the east shore | `work`, oldest first | meadow with wild flowers |
| Clearing | `extras.outside`, `interests` | wild flowers |
| Lighthouse | `extras.sideProject` | it stays as scenery, with no stop |
| Workshop | `skills`, `extras.how`; one tool on the wall for each skill, painted by group (18 at most) | nothing is built |
| Lookout and market | `projects`, one stall for each, newest first, eight at most; the card lists the rest | wild flowers |
| Gate | `extras.next`, `basics.email`, `url`, `profiles` | it stays and closes the walk |

**Jobs.** With more than five, neighbours in time share a plot and its card has a page for each. Walking on turns the pages; so do the two buttons on the card.

**Buildings.** There are fourteen: `clinic`, `school`, `cafe`, `greenhouse`, `farm`, `ship`, `station`, `theatre`, `library`, `lab`, `factory`, `shop`, `studio`, `office`. A job gets one from the words in its title, then from its employer's name, then the next that is free. No two plots look alike.

**Hobbies.** The clearing holds one of `swim`, `garden`, `tent`, `bicycle`, `music`, `easel`, `telescope`, `camera`, `games`, `ball`, `stove`, `books`, `maps`, chosen from the first interest it knows, or a `bench`.

The words it looks for are in `match.js` and are English. Jobs and hobbies in other languages get the next free building and the bench, unless you choose in the settings.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `work`, `outside`, `side`, `skills`, `projects`, `contact` | Which parts have a place. Remove one to hide it. The order along the path does not change. |
| `buildings` | `{ "Employer name": "school" }` | Chooses the building for a job, from the fourteen names above. |
| `hobby` | one of the hobby names above, or `""` | Chooses what stands in the clearing. |
| `colors.accent` | a hex colour | The coat, the cottage roof, the lighthouse bands, the gate, buttons and dates. Cream text sits on it, so keep it dark. |
| `colors.card` | a hex colour | The cards and the map. |
| `colors.ink` | a hex colour | Text on the cards. |
| `colors.lamp` | a hex colour | Lit windows and lamps after dark. |

A value that is not valid is ignored.

## Without 3D

The page is sent as a plain document with a drawn picture above or beside each text. It stays that way without scripts, without WebGL 2, with reduced motion, or when the graphics are too slow to walk smoothly. The pictures in `stills/` come from the same shapes as the live scene; after changing a shape, run:

```bash
node designs/island-realm/make-stills.mjs
```

They use the default colours. The first picture shows a sample set of buildings, not the résumé's own.

## Fonts

Young Serif and Hanken Grotesk, with Noto Serif, Noto Sans Arabic and Noto Sans Hebrew for those scripts (all SIL Open Font License). They are loaded at build time and served from your own site.

## Not done yet

- The brief lets each job name its building. The résumé format has no field for that, so the choice is the `buildings` setting above.
- Chinese, Japanese and Korean text uses the visitor's own system font. A Noto face for these would add many megabytes to every build.
- For right-to-left scripts the cards change sides. For other non-Latin scripts only the typeface changes.
- The page's own labels ("Walk the island", "Where I studied") are in English only.
