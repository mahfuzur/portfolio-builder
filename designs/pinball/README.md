# Pinball

A pinball table seen from straight above, fitted out from a résumé. The furniture is the content: drop targets are jobs, bumpers are projects, standing targets are skills, the loop is study, the lanes at the top are the person's own account and the saucer holds the links. Full brief: [099-pinball](../../briefs/099-pinball.md).

The table, its parts and its lettering are drawn for this design. The only artwork on the playfield is type: the person's initials, with a starburst around them that lights one ray at a time as stories are read.

## What a visitor does

**Holds and lets go.** Hold a flipper up and the ball comes to rest on it, the lamp at the next unread story glows and a dotted line shows the way there. Let go, and the ball is sent along it. It always arrives. One hold for each story lights the whole table, in story order.

| | Keyboard | Mouse | Touch |
| :--- | :--- | :--- | :--- |
| Hold a flipper | Left or right Shift, or the left and right arrow keys | Hold on either half of the table | Hold on either half of the table |
| Flip | A quick tap of the same keys | Click the bare table | Tap the bare table |
| Go straight to a story | Tab to a target, Enter | Click a target | Tap a target |
| Close a story | Escape | The cross, or the bare table | The same |

- A story closes when a flipper is held again, so the table can be read without ever reaching for the cross.
- Only a ball the visitor has struck opens a story. A ball that is falling by itself bounces and lights things, and never interrupts.
- The ball cannot be lost. The drain leads back to the plunger, and the next press launches it.
- When everything is lit, the holds become free shots. "Reset" puts the lamps out.

## What it shows

| On the table | Comes from | Left out when |
| :--- | :--- | :--- |
| Display | `basics.name`, and the first sentence of `basics.summary` (or of `extras.why`; then `basics.label`; then the newest job) | never |
| Lanes, up to three | `basics.summary` with `extras.why`; `extras.how` with `extras.next`; `extras.outside` (or `interests`) with `extras.sideProject` | all are empty |
| Drop targets, up to seven | `work`, one each, marked with the year it began | there are no jobs |
| Bumpers, up to five | `projects`, one each, marked with their initials | there are no projects |
| Standing targets, up to five | `skills`, one each | there are no skills |
| Loop | `education`, all on one card | there is none |
| Saucer | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

The last target of a full group holds everything that is left over. It carries a small count, and each hit brings the next story up. The arrows on a card step through its group.

When a part is missing its neighbours take the room: targets get longer, bumpers spread out, the initials grow. With nothing for the top of the table, the person's name is lettered round the arch instead. `basics.image` is not used, as the brief asks.

## How it works

- `table.js` decides where everything stands. `engine.js` moves the ball and the flippers: gravity, bounces and kicks at 480 steps a second, and nothing at all while the ball rests.
- An assisted shot is a curve found by trying a few hundred and keeping one that touches nothing. The ball runs along it at the speed gravity would leave it. In a crowded place it hops.
- The display is live text. Doto is drawn ten dots to the em, so its letters sit exactly on the unlit dots behind them. Scripts that Doto lacks are drawn from Noto Sans onto a grid twice as fine.
- When most of the text is in a right-to-left script, the display scrolls the other way and cards open on the left.

With reduced motion the ball is put in place instead of moved, and nothing scrolls. With scripts off, when printed, or if the scripts never arrive, every story is there as a plain list.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `opening` | `true` or `false` | The first plunge, with the name spelled out as the ball crosses the arch. `false` starts with the ball on the flipper. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which features the table has. The order is fixed: it is the story order. |
| `colors.playfield`, `chrome`, `ball`, `bumper`, `lamp`, `flipper` | a hex colour, three or six digits | The palette. `playfield` also colours the room, `ball` the cards, and `flipper` the aiming line and the Next button. |

Values that are not valid are ignored.

Fonts: Bungee, Doto and Work Sans, with Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the table fills the height in the middle. The key to the table stands on its left, and stories open on its right.
- **Tablet (820px):** the table stands on the left with the key beside it. Stories come up as a wide sheet.
- **Phone (390px):** the table fills the width, and the key opens from a card on the apron. Stories are bottom sheets, and the table moves up so the ball stays in sight above them.

## Not done yet

- The brief asks for a Noto face for every script. Chinese, Japanese and Korean use a Noto face if the visitor's device has one and the device's own face if not, because those fonts are very large.
- Labels such as "Jobs" and "Hold to aim" are in English only.
- On a phone lower than about 780px the table is scaled down to fit, and some targets become smaller than 44px. The key lists every group at full size.
- There is no sound.
