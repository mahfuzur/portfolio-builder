# Commit Graph

A version history drawn as a graph, where the thing being kept is a career. One indigo line runs out from under the name and down the page, from now to the beginning. Every dot on it is a change with a one-line message beside it; projects and study leave the line, run alongside and curve back in. Open a dot to read what changed and why. Follow a branch and everything else dims, so only its own entries are left to step through. Full brief: [073-commit-graph](../../briefs/073-commit-graph.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The name, and the stroke under it | `basics.name` | never |
| The sentence below | the first sentence of `basics.summary`, or `basics.label` | both are empty |
| The skills above the graph, by group | `skills` | there are none |
| The dashed dot, "Take the next step" | `extras.next`, `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Large dots tagged with an employer | `work` | there are no jobs |
| Small dots on the main line | `work[].highlights`, at the end of the job they belong to | there are none |
| Coral branches: a start, a dot for each highlight, a double ring at the finish | `projects` | there are none |
| Teal branches | `education` | there is none |
| Two short branches ending in an open ring | `extras.sideProject`; `extras.outside` with `interests` | empty |
| "adds" labels | `skills`, on the first entry that names each one | no entry names it |
| The last dot, "Begin here" | all of `basics.summary`, `extras.why`, `extras.how` | never; with nothing to tell it says that the line starts here |

`basics.image` is not used: the design has no photographs.

- A project or course with a start and no end is still open: its line runs up to now and ends in an open ring.
- One without a start is a single dot on a short loop. If it has no end either it says "undated". Undated projects stand at the top, undated study near the beginning.
- A year without a month is sorted as the middle of that year.
- Side by side, three branches get a lane each and the rest share a grey lane with a count. A phone has room for one; the others are dashed stubs with a count, and are drawn in full when followed.
- Entries more than ten years older than the newest date stand closer together.
- A history of three entries or fewer starts with all of them open.

## Reading it

- **Open** an entry with its dot or its message. Any number can be open.
- **Follow** a branch from its label, or from the list beside the graph on a desktop. The branch is lit from the dot where it left to the dot where it came back, the job it ran beside stays half lit, and a bar gives older, newer and stop.
- **Keyboard:** the up and down arrows, Home and End move between entries (only the branch's own while one is followed), Enter opens, Escape stops following.
- A skill in the list above the graph opens the entry where it first appears (desktop).

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `education`, `side`, `outside`, `skills`, `contact` | Which parts are in the history. Their order is always time. |
| `draw` | `true` or `false` | Whether the lines ink themselves in. With `false` the graph is there from the start. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` follows the script of the name. Right to left puts the graph on the right. |
| `why` | employer, project or school name → a sentence | The "Why" of that entry. A résumé has no field for it. Without one a job shows its summary as "What for", and a project or school shows no reason. |
| `adds` | skill → employer, project or school name | Puts a skill on an entry yourself. Otherwise a skill is placed on the oldest entry whose text has every word of it. |
| `words` | see `WORDS` in `model.js` | Replaces any of the design's own words, for example `{ "job": "Join as {role}", "adds": "learns" }`. |
| `colors` | `ground`, `ink`, `main`, `projects`, `study`, `muted`: a hex colour, `#rgb` or `#rrggbb` | The paper, the text and the lines. |

The `why` and `adds` that come with the design were written for the sample résumé. They are matched by name, so they do nothing for anyone else; replace them with your own.

## Widths

- **Desktop (1280px):** a 120px graph, the date, the message, and a list of the branches that stays in view.
- **Tablet (820px):** the same graph without the list; a key of the line colours stands above it, and the skills are plain text.
- **Phone (390px):** a 56px graph with the date above the message, and messages of two lines at most until opened.

## How it is drawn

Each entry draws its own piece of the graph (`Gutter.jsx`), and the pieces meet end to end. Nothing is measured, so the lines stay joined when an entry opens, and the whole graph is there without scripts, with every entry open. The inking is a sheet of paper over the graph that is drawn back as the page is scrolled. With reduced motion there is no sheet.

Fonts: Geist Mono and Sora (SIL Open Font License), loaded at build time and served from your own site.

## Not done yet

- The brief asks for Commit Mono. `next/font/google` does not offer it, so Geist Mono, the closest it has, is used.
- The brief gives `#8b8b85` to the dates. That is too pale to read at their size, so it is used for lines, and words get a darker mix of it with the ink.
- Messages about jobs, projects and study are written in the present tense. Highlights are shown as the résumé has them, often in the past.
- The page's own words are English unless replaced with `words`, and a role is written with a small first letter after "Start as".
- Scripts that Geist Mono and Sora lack use a sans-serif from the visitor's device.
