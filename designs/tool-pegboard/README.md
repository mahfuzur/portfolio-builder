# Tool Pegboard

The back wall of a small workshop: green perforated hardboard, a hand tool on every hook and its outline painted behind it in white. Each tool stands for one skill. Below it runs a bench with a clipboard, some finished pieces and a drawer. Full brief: [152-tool-pegboard](../../briefs/152-tool-pegboard.md).

## What a visitor does

- **Takes a tool down.** It hangs from wherever it was grabbed and swings. Let go near its outline and it springs back, a little too far, rocks and settles while its neighbours sway. Let go anywhere else and it drops, knocks on the bench and stays there.
- **Reads the tag** in the bare outline. It says where the skill was used; "Read more" quotes the words that say so and leads to that job or project.
- **Taps a tool** to pull its tag in front. "Take down" on the tag does it without any dragging; pressing a tool on the bench hangs it back.
- **Turns the dockets** on the clipboard by dragging a sheet up over the clip, or with the arrows under it. "All jobs" lays them out in one list.
- **Picks up a finished piece** or the clipboard (by its metal clip) and puts it elsewhere on the bench. Pressing a piece reads its ticket.
- **Pulls the drawer** open, or presses it, for the contact links.
- **"Put everything back"** on the front of the bench tidies up. Beside it are the names of the skills that were taken down.

On a touch screen a swipe scrolls. A short hold, or a sideways pull, lifts a tool, and near the edge of the window the page moves along with it.

| Key | Does |
| :--- | :--- |
| Tab | Moves through tools, tags, dockets and pieces |
| Enter, Space on a tool | Takes it down; again, hangs it back. Its place on the board stays marked meanwhile |
| Enter, Space elsewhere | Reads a ticket or a tag, turns a docket, opens the drawer or a roll |
| Escape | Puts back whatever is being read |

Nothing moves until something is touched.

## What it shows

| On the wall | Comes from | Left out when |
| :--- | :--- | :--- |
| Masking tape | `basics.name`, on two strips when it is long; `label` and `location` on a smaller one | never; the small strip when both are empty |
| Taped note | the first sentence of `basics.summary` (else of `extras.why`, `how`, `outside` or `next`). "More about me" holds all of them, with `interests` when `outside` is empty | all are empty |
| **Skills:** tools on hooks | each keyword in `skills`, or the group's name when it has none | there are none; bare hooks wait instead |
| **Education:** framed certificates on two hooks | `education` | there is none |
| **Experience:** dockets on the clipboard | `work`, one sheet each. A long one is cut short and "Read the rest" shows all of it | there is none |
| **Projects:** pieces with a ticket | `projects`, then `extras.sideProject` | there are none |
| Drawer marked Contact | `basics.email`, `url`, `profiles` | all are empty |

The four words in bold are the brief's four stencilled words. `basics.image` is not used.

- **More than thirty skills:** each group with several skills hangs as one canvas roll that unrolls when it is pulled down or pressed. If that is still more than thirty, the last hook holds a roll with the rest.
- **More pieces than fit on the bench** stand on shelves above it.

### Where a skill was used

A résumé has no field for it, so `model.js` looks: a job or a project counts when one of its own sentences, or a project's keyword, names the skill. Endings are ignored ("Waterfronts" finds "waterfront"), and so are words that suit any trade, like "design". Nothing is guessed. When nothing names the skill, the tag gives only the group it belongs to. To say it yourself, use the `usedAt` setting.

### The drawings

`tools.js` holds twenty-four tools and `pieces.js` twelve small wooden pieces, all drawn in code, without a maker's mark. A skill or project gets one by a number made from its name, and none comes twice until all have been used. The shape means nothing: it does not say what the skill is, that anyone uses that tool, or how good they are. Screen readers hear the skills and where they were used, never a tool.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `skills`, `education`, `experience`, `projects`, `contact` | Which parts are on the wall. Their places are fixed; the name is always there. |
| `usedAt` | `{ "Skill": ["Employer", "Project"] }` | Adds places to a skill's tag. Names must be written as in the résumé; others are ignored. |
| `tools` | `{ "Skill": "trowel" }` | Your own choice of shape: a key of `TOOLS` in `tools.js`. |
| `pieces` | `{ "Project": "boat" }` | The same for a project: a key of `PIECES` in `pieces.js`. |
| `colors.board`, `outline`, `bench`, `steel`, `handle`, `ink` | a hex colour, `#rgb` or `#rrggbb` | The hardboard, the paint, the wood, the metal, the grips, and shadows and writing. If the outline colour cannot be read on the board, words painted there turn black or white. |

Values that are not valid are ignored.

Fonts: Saira Stencil, Patrick Hand and Barlow (SIL Open Font License), with Noto Sans for other scripts, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** five hooks across, with note, certificate and clipboard in a column on the right. The bench is in sight, so a dropped tool is seen to land.
- **Tablet (820px, upright):** the tools take the whole width; certificate and pieces stand beside the clipboard under them.
- **Phone (390px):** two hooks wide, and the wall scrolls down to the bench. Pieces stand two to a shelf, links lie in one column. The clipboard swings but always returns to its place.

Right-to-left résumés mirror the wall. A tag in a non-Latin script has its string on the other side. With reduced motion nothing swings: a tool follows the hand straight, appears on the bench or on its hook, and its tag fades in. Without scripts the page is a plain list of everything.

## Not done yet

- The brief names Saira Stencil One, which Google Fonts has replaced with the variable family Saira Stencil. That is used, at weight 800.
- Tools knock on the bench and its ends and jolt others lying near, but pass in front of one another instead of piling up. Pieces and the clipboard always land upright, so that they can be read.
- Certificates hang still.
- Skills are matched by words, so work that describes a skill in other words is not found.
- Words the design adds itself ("Used at", "Put everything back") are English.
- On a phone a dropped tool falls out of sight, because the bench is at the foot of the page. It is there when the visitor arrives.
- Looked at only in Chrome.
