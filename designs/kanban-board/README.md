# Kanban Board

A pale working board, the kind a team keeps on the wall. Three shallow trays headed Then, Now and Next hold white cards with a coloured strip along the top: blue for a job, coral for a project, moss for a course of study, ink for the person's own words. A fourth column, Your picks, starts empty and belongs to the visitor. Full brief: [081-kanban-board](../../briefs/081-kanban-board.md).

## What a visitor does

- **Arranges the cards.** Drag a card to another place in its column or to another column. On release it jumps into the nearest slot and the cards below step down.
- **Fills Your picks.** Cards dropped there stay, in the visitor's order, through every regrouping and through a reload.
- **Makes a one-page summary.** The button at the foot of the picks turns them into a sheet to print, or to share by its address (`#picks=…`). Whoever opens the link sees the sheet first and can go on to the board. When the cards do not fit one page, the sheet leaves out links and labels, then keeps one sentence each, then one line each, and says that it was shortened.
- **Regroups the board** by time, by kind or by skill. Cards are simply in their new columns.
- **Presses a label in the legend.** Its cards stay up and the others sink into the tray; the head of the board lists what the label covers.
- **Unfolds a card** by clicking it. The story opens inside the card.

With a keyboard: Tab to a card, M to pick it up, arrow keys to move it, Enter to put it down, Escape to put it back. The grip opens a list of columns when pressed. Moves are read out ("Moved to Your picks, position 2").

## What it shows

| On the board | Comes from | Left out when |
| :--- | :--- | :--- |
| Head of the board | `basics.name`, `label`, `location` | each line when empty |
| About me, pinned first in Now | `basics.summary`; unfolds to `extras.why`, `how`, `outside` (or `interests`) | all are empty |
| Blue cards | `work`. A job with no end date hangs in Now, the rest in Then | there are no jobs |
| Coral cards | `projects`. One with a start and no end date hangs in Now, the rest in Then | there are no projects |
| Coral card "Side project", in Now | `extras.sideProject` | it has no name |
| Moss cards at the bottom of Then | `education`. One still going hangs in Now | there are none |
| How to reach me, first in Next | `basics.email`, `url`, `profiles`. After five links the rest unfold | there are none |
| What I hope to do | `extras.next` | it is empty |
| Labels and legend | project `keywords` and `skills`, coloured by skill area | nothing matches |

An empty column keeps its place with one quiet line. A column shows eight cards and then "Show older". A card shows four labels and a count of the rest. `basics.image` is not used.

By kind there is a column for Work, Projects and Study, when there are cards for it, and one headed About for the person's own cards. By skill each area that has cards gets a column, and what matches no area hangs under "Everything else". A way of grouping that would change nothing is not offered.

## Things it works out by itself

- **Which skills a card used.** A project carries its own keywords. Beyond that, the words of each skill are looked for in the text of the card, and a job that names one of the projects takes that project's labels too. Correct a card with the `labels` setting.
- **Card numbers** run in date order, 01 being the oldest.
- **Cards without dates** are spread evenly among the dated ones, in the order the résumé gives them.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `group` | `"time"`, `"kind"` or `"skill"` | How the board hangs when it is opened. |
| `sections` | any of `about`, `work`, `projects`, `side`, `education`, `contact`, `next` | Which cards are on the board. |
| `headings` | `then`, `now`, `next`, `picks`: any words | The headings of the columns. |
| `labels` | a map from an employer, project or school to a list of skills, such as `{ "Harbour Steps": ["Drawing"] }` | Replaces the labels of that card. |
| `deal` | `true` or `false` | The opening, in which the cards leave one stack for their columns. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | Which side Then hangs on. `auto` follows the script of the name and summary. |
| `colors.board`, `card`, `ink`, `work`, `project`, `study` | a hex colour | The board, the cards, the writing and the three strips. |
| `colors.labels` | a list of hex colours | One per skill area, used again from the start when there are more areas. |

Fonts: Public Sans and Overpass Mono (SIL Open Font License), loaded at build time and served from your own site. Other scripts use the reader's own system font.

## Widths

- **Desktop (1280px):** four equal columns, each with its own scroll. When a grouping has more columns than fit, they scroll sideways beside Your picks, which stays put.
- **Tablet (820px):** three trays above, and Your picks as a shelf along the bottom where cards lie side by side. Cards are dragged by the grip, so a finger anywhere else scrolls.
- **Phone (390px):** one column with the next looking in, swiped sideways or chosen from the row of names that stays at the top. It opens on Now. "Move to" on each card takes the place of dragging. The page scrolls instead of the column.

With reduced motion the opening is dropped; everything else is instant already. Without scripts, and when the board is printed, every story lies open under its column's heading.

## How it is made

`model.js` turns the résumé into cards, labels and columns. `useDrag.js` is the hand: it carries a copy of the card and finds the nearest slot. `Card.jsx` is one card, `Summary.jsx` the one-page sheet, `index.jsx` the board, the keys and the phone's columns.

## Not done yet

- Buttons, card titles such as "About me" and the headings by kind and skill are in English whatever language the résumé is in. The four main headings can be changed in the settings.
- An end date in the future counts as finished, so a course that ends next year hangs in Then.
- Only the picks are remembered. Cards moved between the other columns go back when the page is reloaded or regrouped.
