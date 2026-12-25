# Circuit Board

A green circuit board seen from above, larger than the window. The biggest chip is the person. The other parts are jobs, projects, skills, schools and links, and the copper between them is real: a trace runs from a skill to a job only when that job used the skill. Rest on a part and light runs out along its traces to everything it is wired to. Full brief: [136-circuit-board](../../briefs/136-circuit-board.md).

## What it shows

| On the board | Comes from | Left out when |
| :--- | :--- | :--- |
| Central chip with initials, and the legend beside it | `basics.name`, `label` (or `location`), first sentence of `summary` (or `extras.why`) | each line on its own |
| Its card | `summary`, `location`, `extras.why`, `how`, `outside` (or `interests`), `next`, and all links | each on its own |
| Black chips along the main bus | `work`, newest first | there are no jobs |
| Gold pins on a chip | one for each of its `highlights`, sixteen at most; the card has them all | |
| Pale boxed modules | `projects` | there are none |
| Boxed module in a dashed outline | `extras.sideProject` | it is empty |
| Banks of small parts | `skills`, one bank for each group, twelve to a bank | there are none |
| Large round parts by the power inlet | `education` | there is none; the inlet stays |
| Gold fingers on the lower edge | `basics.email`, `url`, `profiles` | there are none |

`basics.image` is not used: the chip carries initials.

A skill used in one place is a small black part, in two places a larger brown one, in three or more a coil, and its trace gets wider.

## How the traces are made

A résumé does not say which skill was used where, so the board reads it off the text and guesses nothing else:

- **Skill to job:** the full name of the skill is written in the job's position, summary or highlights, or the skill belongs to a project of that job.
- **Skill to project:** the full name is written in the project's text, or one of its `keywords` is that skill. A keyword may be half of a double name: "Drainage" counts for "Grading and drainage". The trace goes to the job the project belongs to, or to the project itself when it belongs to none.
- **Project to job:** one names the other in its text, or the project's dates fall inside exactly one job. The card then says "same years".
- Names of three letters or fewer ("CAD", "R") must match in capitals. "Waterfront" and "Waterfronts" are the same.
- A skill found nowhere moves to a bank called Spares and gets no trace. When nothing at all could be wired, every skill stays in its own group.

This finds too little when the résumé uses other words, and now and then too much when a skill has an everyday name. Correct both in `design.json`:

```json
"wires": {
  "Planting design": ["Fernbank Studio", "Schoolyard Rain Gardens"],
  "Teamwork": []
},
"belongs": { "Kiln Yard Pocket Park": "Tidewater Parks Trust" }
```

A skill listed in `wires` gets exactly the traces you name, whatever the text says; an empty list means none. Write `"Employer, position"` to mean one of several posts at the same place. Names that match nothing are ignored. **The entries that come with the design belong to the sample résumé: replace them with your own.**

## Using it

- **Rest** the pointer on a part: its traces light and its card docks at the side. **Click** to hold the card, and click the bare board to let go.
- **Move along a trace:** the light runs ahead to the next part and a tag names both ends. Click, and the view rides along with it.
- **Names on a card** do the same: choose one and the view follows the light there.
- **Drag**, scroll or press the arrow keys to move the board. The small outline shows where you are; click or drag it to jump. **Centre** goes back to the middle.
- **Touch:** a tap stands in for resting.
- **Keyboard:** Tab goes through the parts and lights them, Enter holds the card and moves into it, Escape goes back.
- **Parts list** has every part by name.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `work`, `projects`, `side`, `skills`, `education`, `contact` | Which parts are on the board. The order on the board does not change. |
| `wires` | `{ "Skill": ["Employer or project", ...] }` | The traces of a skill, instead of those found in the text. |
| `belongs` | `{ "Project": "Employer" }` | The job a project is wired to. `""` for none. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `rtl` mirrors the whole board. `auto` does so when the name is in a right-to-left script. |
| `powerOn` | `true`, `false` | Whether light runs down the bus when the page opens. |
| `colors.mask`, `colors.under` | a hex colour | The board, and the darker green beneath it. Keep both dark: the lettering stands on them. |
| `colors.copper`, `colors.legend` | a hex colour | Traces and pads; printed lettering and the paper of the cards. |
| `colors.pulse`, `colors.lamp` | a hex colour | The running light, and the lamp by the name. |

## Widths

The board is laid out and routed afresh for each, never scaled.

- **Desktop (1280px):** a wide board, up to eight jobs to a bus row. The card docks right, or left when the part is on the right.
- **Tablet (820px):** an upright board, three jobs to a row. The card is a sheet across the foot in two columns.
- **Phone (390px):** a tall board two screens wide, two jobs to a row, the name under the chip. The card rises from below and the board moves the chosen part above it. No lettering is under 14px, and the smallest part is 48px across.

With more than two bus rows, half of them go below the middle. A phone held sideways gets the card at the side and no small outline.

## Without motion, without scripts

With reduced motion nothing travels: traces and parts switch to lit, and the view jumps. With scripts off the board is still drawn and can be scrolled, and each part is a link to its entry in grouped lists below, which also say what it is connected to. Printing gives those lists.

## Fonts

Share Tech Mono for the lettering and Hanken Grotesk for the cards, with Noto Sans (Cyrillic, Greek, Devanagari), Noto Sans Arabic and Noto Sans Hebrew for those scripts. All SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The brief gives a chip sixteen pins at most. That holds for points, but a job with more than fourteen wires gets a longer chip with more pins, so that every trace still ends on one.
- Schools are wired only to the power inlet. A skill learned at a school has no trace to it, because the brief ties skills to jobs.
- The board's own words ("Work", "Spares", "Wired to jobs") are in English only.
- Chinese, Japanese and Korean text uses the visitor's own system font. A Noto face for these would add many megabytes to every build.
- Laying the traces takes a moment for a very large résumé (over a hundred wires), most noticeably on a slow phone.
