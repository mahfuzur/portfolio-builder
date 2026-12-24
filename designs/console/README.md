# Console

A terminal window. The visitor types a command, or taps one, and each command prints a part of the person. Full brief: [001-console](../../briefs/001-console.md).

## What it shows

| Command | Comes from | Hidden when |
| :--- | :--- | :--- |
| `about` | `basics.summary`, `extras.why`, `extras.outside` (or `interests`), `extras.sideProject` | all are empty |
| `story` | `work` and `education`, oldest first | both are empty |
| `work`, `open <name>` | `projects` | there are no projects |
| `stack` | `skills` | there are no skills |
| `how` | `extras.how`, `extras.next` | both are empty |
| `resume` | `work` and `education`, newest first | both are empty |
| `contact` | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

`help`, `theme` and `clear` are always there.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `theme` | `"dark"` or `"paper"` | The theme the page opens in. The visitor can still switch with `theme`. |
| `sections` | any of `about`, `story`, `work`, `stack`, `how`, `resume`, `contact` | Which commands exist, and their order in `help` and in the row of buttons. Remove one to hide it. |
| `colors.dark.accent`, `colors.paper.accent` | a hex colour | Prompt mark, links and focus ring in that theme. |
| `colors.dark.highlight`, `colors.paper.highlight` | a hex colour | The line under the name and the command names in lists. |

Font: JetBrains Mono (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** one column, 920px at most. Names on the left, what they mean on the right.
- **Tablet (820px):** the same two columns, with every command, folder and link at least 44px high. The line of commands under `about` stays on one line.
- **Phone (390px):** each name sits above its description, and the buttons wrap under the prompt.

On touch screens the Commands button drops its `Ctrl K` hint.

## Not done yet

The brief asks for the prompt to mirror to the right for right-to-left scripts. Text in those scripts prints correctly, but the layout does not mirror yet.
