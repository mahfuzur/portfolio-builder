# Insect Cabinet

A collector's low mahogany cabinet, printed in flat colour like an old plate. One column of shallow drawers, one for each part of a career. Open a drawer and its tray is seen from above through glass: beetles for jobs, moths for projects, long series of very small beetles for skills, dragonflies for courses of study, each on a pin with its labels beneath. Full brief: [137-insect-cabinet](../../briefs/137-insect-cabinet.md).

No specimen is a real species, and none has a species name. Each is drawn by the program from the words it stands for, so the same words always give the same insect. They are symmetrical, legless and still.

## What a visitor does

- **Opens a drawer.** The cabinet is replaced by the tray in a single cut. The brass knob shuts it, and the drawers above and below are named on either side of the knob.
- **Reads the labels.** Choosing a specimen lays its labels out at reading size: what it is, where and when, and what came of it.
- **Follows a pattern.** Jobs at one employer share a wing pattern, and a project wears the pattern of the job it goes with. "Same pattern" under the labels leads from a beetle to its moths and back. Under a skill, "Named on the labels of" leads to the work that mentions it.
- **Turns the propped card over** for the rest of what the person says about themselves.

Every drawer has its own address (`#projects`), and the browser's back button shuts it.

| Keyboard | |
| :--- | :--- |
| Tab, then Enter or Space | open a drawer, press the knob |
| Arrow keys, Home, End | move through the compartments |
| Enter | read a specimen's labels |
| Escape | put the labels back (phone), shut the drawer |

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| Brass plate | `basics.name`, `label`, `location` | never; the line under the name goes when empty |
| Propped card | front: the first sentence of `basics.summary`, or else of `extras.why`, `how` or `outside`. Back: all of `summary`, `why`, `how` and `outside` (or `interests`) | all are empty. With nothing more to say, the card does not turn |
| Experience | `work`, a beetle each. Jobs at one employer stand together | there are no jobs |
| Projects | `projects`, a moth each, then `extras.sideProject` | there are none |
| Skills | `skills`, a row for each group and a small beetle for each keyword. Groups without keywords share one row | there are none |
| Education | `education`, a dragonfly each | there is none |
| Contact | a loan slip with `basics.email`, `url` and `profiles`, and an outlined place kept for `extras.next` | there are no addresses; `next` then goes on the back of the card |

- A tray holds 24. More than that and the section gets drawers I, II and so on.
- A tray is six compartments wide (three on a phone). With six specimens or fewer, each has a double compartment.
- Tiny labels stop at 40 characters. The enlarged ones carry everything.
- A cabinet has two drawers at least. The spare one is a plain front with a knob and no card, and it does not open.
- `basics.image` is not used.

**How a project finds its job.** `model.js` looks for a job that names the project or is named by it, and failing that the job that shares the most months with it. This decides the pattern and nothing else: no label says that a project was done for an employer. A project with neither gets a pattern of its own.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts there are, and the order of the drawers. `about` is the propped card and keeps its place. |
| `labels.<section>` | a short text | What is typed on that section's drawer. |
| `wallpaper` | `true` or `false` | The moths and beetles printed on the wall. |
| `colors.wood`, `shadow`, `lining`, `brass`, `ink`, `green` | a hex colour, `#rgb` or `#rrggbb` | The six colours of the cabinet. Everything else, the insects included, is a tint of these. |

Values that are not valid are ignored.

## Fonts

Libre Baskerville for the plate and the cards, Inconsolata for the pin labels. Noto Serif (Latin, Cyrillic, Greek), Noto Naskh Arabic and the Noto Serif for Bengali, Devanagari, Hebrew, Tamil and Thai take over for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the plate stands on the cabinet with the card propped against it. In a drawer, the labels are threaded on a pin beside the tray.
- **Tablet (820px):** the plate is screwed to the wall above, larger, and the card stands under it. The labels lie side by side below the tray.
- **Phone (390px):** the drawers are bars across the whole screen. Trays are three compartments wide, or one to a row with its labels beside it when there are three specimens or fewer. The labels come up as a sheet.

A right-to-left name turns the cabinet round: card holders on the right, trays filled from the right. Without scripts every drawer lies open under the cabinet with its labels at reading size.

## Choices worth knowing

- Nothing moves, so reduced motion changes nothing. Opening, shutting and choosing are cuts, and hover and focus change a colour or an outline.
- A résumé does not say who identified a specimen, so the bottom label holds the result: the `highlights`, or else the `summary`.

## Not done yet

- The brief makes every tray six compartments wide, three on a phone. Six specimens or fewer get double compartments here, and three or fewer get a row each on a phone: at the brief's size a short list was lost in its tray.
- The brief gives every specimen three labels. A course of study has two, because a résumé holds no result for it, and a small beetle in a skill row carries one, because the row's own card says where it belongs. A job or project with nothing to say about its result also has two.
- Chinese, Japanese and Korean use the serif on the visitor's own device. Their web fonts would add hundreds of files to every build.
- The words the cabinet adds itself, such as "Shut" and "Same pattern", are in English. Only the drawer cards can be changed in settings.
- Skills are matched by whole words, so work that describes a skill in other words is not found.
