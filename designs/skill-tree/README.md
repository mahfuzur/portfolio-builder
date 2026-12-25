# Skill Tree

A slab of dark slate with a tree cut into it. The person is the root, each area of ability is a limb, and every skill is an engraved ring at the end of its own groove. Light pours out of the root and climbs until the whole tree is lit. It is all lit because all of it is real: nothing is locked, and nothing has a level, a score or a price. Full brief: [103-skill-tree](../../briefs/103-skill-tree.md).

The tree, its glyphs, rings and lettering are drawn for this design and follow no existing game.

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The root's name plate | `basics.name`, `basics.label` | never |
| The sentence cut beside the root (under it on a phone) and the place | the first sentence of `basics.summary`; `basics.location` | they are empty |
| The root's plate | `basics.summary`, `extras.why`, `how`, `outside` (or `interests`), `next`, and all of `education` | each on its own |
| Limbs | `skills`, one for each group with keywords | there are none, see below |
| Round nodes | `skills[].keywords` | |
| Nodes ringed in blue | skills tied to an entry in `education` and not used in an earlier job or project | none is |
| Diamonds | `projects`; the dashed one is `extras.sideProject` | there are none |
| The rail along the bottom | `work` | there are no jobs |
| The maker's plate in the corner | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

`basics.image` is not used: the root shows initials.

- Groups without keywords are skills themselves and share one limb.
- There are five limbs at most. Further areas go into one called "Other".
- A limb has nine nodes at most. With more, the ninth is a "plus" whose plate lists the rest.
- Without any `skills`, the limbs are job titles and their nodes are the duties (`highlights`), or the employers when no duties are given. Without jobs either, there is one limb for study.

## How the branches are derived

A résumé does not say which skill led to which, so the tree does not claim to know.

- **Root to limb to skill** is only the grouping and the order in `skills`.
- **A skill that stands on another skill** does so because one job, project or course called for both. Its plate says which. It does not mean that one came first or is needed for the other. Each skill carries one other at most, taken in résumé order.
- **Height, side and position mean nothing else.** They make the tree even. The fullest of three limbs stands in the middle on a wide screen.
- **"Used at", "Used for" and "Learned at"** come from three places: a skill's name written in the text of a job, project or course; a project keyword of the same name ("Drainage" counts for "Grading and drainage"); or the `ties` setting. Without any of these a plate only says which limb the skill is on.
- **A project** hangs under one skill it called for. Its dots to the others appear when it is opened. Projects tied to no skill hang under the name plate.
- **Glyphs** are picked by words in the name, in English. A name with no known word takes the glyph of its limb. They are decoration.

## Using it

- **Drag** the panel, or use the wheel; pinch, or hold Ctrl and use the wheel, to scale. **Whole tree** steps back to show all of it, and again returns to the root. The legend goes to a limb.
- **Open a node** and light runs up to it from the root while the rest dims. Its plate says where the skill was learned and used.
- **Choose a job, project or course**, on a plate, on the rail or by its diamond. A drawer opens with its story, and every skill it called for lights up, so its shape is drawn across the tree.
- **Keyboard:** Tab reaches the tree. Up goes to a child, down to the parent, left and right to siblings. Enter opens, Escape closes.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `education`, `side`, `contact` | Which parts are shown. The tree itself is always there. |
| `ties` | `{ "Skill": ["Employer, project or school", ...] }` | Where a skill was learned or used, by name. Names that match nothing are ignored. The ones here belong to the sample résumé: replace them with your own. |
| `glyphs` | `{ "Skill or area": "pen" }` | Picks a glyph yourself. The twenty names are in `glyphs.js`. |
| `pour` | `true` or `false` | Whether light pours up the tree when the page opens. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | The side and alignment of the plates. `auto` follows the script of the name. |
| `colors` | `slate`, `channel`, `glow`, `core`, `text`, `study` | Hex colours. Anything else is ignored. |

Fonts: Marcellus, Karla and Chivo Mono (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** limbs side by side, up to three in a row. Plates open beside their node, the drawer is as wide as the rail.
- **Tablet (820px):** two limbs low on either side of a trunk and the next above them, so the tree grows upright. A plate opens under its node where there is no room beside it.
- **Phone (390px):** the same upright tree, drawn narrower, with 48px nodes and names on up to three short lines. The opened node moves to the top centre with its plate hanging under it. The legend is a column of glyphs, the maker's plate a row of links.

A tree just too tall for the screen is shown whole, a little smaller.

With reduced motion the tree is lit at once and nothing flows, breathes or glides. Without scripts, or if they fail to start, the page is an indented outline. It is also what is printed.

## Not done yet

- The brief's fourth tier, "specific methods", has no field in a résumé. The upper nodes are ordinary skills, placed by the rule above.
- No programming language or product is in the glyph list, so such skills take the glyph of their limb unless `glyphs` says otherwise.
- Text matching finds little in most résumés, so a new owner should fill in `ties`.
- Diamonds open the drawer, not a plate beside them, so that the shape they light is not covered.
- Letters outside Latin use fonts from the visitor's device, and the design's own words are English.
