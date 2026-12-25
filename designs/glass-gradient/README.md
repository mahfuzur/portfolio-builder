# Glass Gradient

Six sheets of frosted glass hang one behind another in slow, soft colour. A layer list beside them switches each sheet on and off, so the visitor peels the person back in any order. Full brief: [061-glass-gradient](../../briefs/061-glass-gradient.md).

## What a visitor does

- **Switches a sheet off** with its eye in the layer list, or with the eye on the front sheet itself. It floats up and fades, and the rest ease forward.
- **Clicks a name in the list** to see that sheet alone, with Contact behind it.
- **Clicks a sheet that shows from behind** to lift away everything in front of it.
- **Shares the cut.** The address follows the switches (`#show=skills,projects`), "Copy link" copies it, and opening it brings back the same sheets. "Show all" restores the stack.
- **Prints the cut.** On paper the sheets that are on follow one another.

The front sheet stops drifting while the pointer or the keyboard is on it, so it can be read.

## What it shows

| Sheet | Comes from | Hidden when |
| :--- | :--- | :--- |
| About | `basics.name`, `label`, `location`, `summary`, `extras.why`, `extras.how`, `extras.outside` (or `interests`), `extras.next` | never |
| Experience | `work`; from the ninth job on, one line each | there are no jobs |
| Projects | `projects`, eight at first; `extras.sideProject` | both are empty |
| Skills | `skills`; skills without keywords share one row of pills | there are no skills |
| Education | `education` | it is empty |
| Contact | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

Contact is always at the back and cannot be switched off. When there is no Contact sheet, the last sheet left on stays on.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `contact` | Which sheets hang in the stack. The first four keep the order given here, front to back. About is always in front and Contact always at the back. |
| `drift` | `0` to `2` | How far the sheets and the forms drift. `0` keeps everything still. |
| `colors.peach`, `colors.lilac`, `colors.sky` | a hex colour | The gradient and the rounded forms. Their light and dark sides are mixed from these. |
| `colors.glass` | a hex colour | The tint of the sheets. Keep it light, because the text on it is dark. |
| `colors.ink`, `colors.plum` | a hex colour | Text; and switches, links and the focus ring. |

Fonts: Outfit for the name and headings, Figtree for reading (both SIL Open Font License). Rubik (same licence) stands in for Cyrillic, Hebrew and Arabic letters. Other scripts use the visitor's own typeface.

## Widths

- **Desktop (1280px):** the list stands at the left. Each sheet is set 28px down and across from the one in front, and the strip that shows carries its name.
- **Tablet (820px):** the same stack, with the list lying along the bottom as round switches over their names.
- **Phone (390px):** sheets fill the width and the ones behind peek 12px above. The list is a drawer: closed, a row of round 48px switches; open, one line per sheet with names to tap.
- **Low windows,** such as a phone held sideways, keep the list at the side and use smaller steps.

A name in a right-to-left script mirrors the stack and the list.

## Fallbacks

- **Reduced motion:** nothing drifts, and switching a sheet is a cross-fade.
- **More contrast, less transparency, or no background blur:** the sheets turn nearly opaque.
- **Scripts off, or not arriving within nine seconds:** the sheets lie one under another, all open.
- **Screen readers** always receive every sheet in order. Reaching a link on a sheet that is not in front brings that sheet forward.

## Not done yet

- Sheet titles and buttons are in English whatever the résumé's language.
- The names under the round switches of the closed phone drawer are 12px, because six of them share 390px. The brief asks for 16px text on a phone; the open drawer has the names larger.
- The brief gives About a name, a sentence and a short paragraph. The optional `extras` texts have no sheet of their own, so they sit below that paragraph and the sheet scrolls when they do not fit.
