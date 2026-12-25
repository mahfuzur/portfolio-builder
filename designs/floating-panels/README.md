# Floating Panels

A dark room with no visible walls, and in it one sheet of smoked glass for each part of the résumé, hanging one behind another. The visitor stands in the doorway and sees them all, then moves the camera through the stack. Full brief: [190-floating-panels](../../briefs/190-floating-panels.md).

## What a visitor does

- **Moves forward and back.** The wheel, a swipe, a pinch, `+` and `-`, the arrow keys, Page Up and Page Down, Space, or the two buttons at the foot. The sheet in front grows, dissolves at the lens, and the camera rolls a degree or two and turns to meet the next one square on. It always comes to rest in front of a sheet, never between two.
- **Reads what is left through the glass.** The sheets still to come rise away behind the one being read, with their titles showing above it, so the depth of the room says how much there is.
- **Presses any sheet in view** to fly to it, or its tick on the depth rail.
- **Chooses a job or a project.** A thinner sheet comes forward through the glass with the whole of it, and the list steps back. Escape or the cross puts it away.
- **Goes back to the doorway** with "See the whole room", `0`, Home or Escape.

Each sheet has an address (`#projects`), so it can be shared.

## What it shows

| Sheet | Comes from | Not hung when |
| :--- | :--- | :--- |
| The nearest | `basics.name`, `label`, `location`, `summary` (its first sentence is set large; without a summary the label or the newest job stands there), then `extras.why`, `extras.how`, `extras.outside` (or `interests`) | never |
| Experience | `work`: six rows. More hang on further sheets titled "Earlier", closer behind | there are no jobs |
| Projects | `projects`, six panes to a sheet, then `extras.sideProject`, marked "On the side" | both are empty |
| Skills | `skills`, on a tall narrow sheet hung to one side | there are none |
| Education | `education`, on a small sheet | it is empty |
| Contact, the last and brightest | `extras.next`, then `basics.email`, `url`, `profiles` | there are no links. `extras.next` then moves to the nearest sheet |

A job with nothing but a title, an employer and dates is a plain row; there is no thinner sheet to open. `basics.image` is not used: no sheet is kept for a photo.

A sheet is never taller than four fifths of the window. Longer text scrolls inside it and fades at the foot. For right-to-left scripts the whole room is mirrored.

## Reading through glass

The sheet being read rests exactly where one pixel is one pixel, so its letters are sharp. It also darkens from 60 to 92 percent as the camera squares up, and the text of the sheets behind drops to a sixth of its strength. Their titles stay strong where they stand clear of nearer sheets and fade where a nearer sheet covers them. The blur on distant text is only an addition: nothing depends on it.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `contact` | Which sheets hang in the room, nearest first. The sheet with the name is always in front and Contact always at the back. |
| `motes` | `0` to `120` | How many motes of dust are in the air. |
| `colors.room`, `colors.glass` | a hex colour | The dark, and the tint of the sheets. Keep both dark: the text is light. |
| `colors.text`, `colors.quiet` | a hex colour | Reading text; and dates, labels and the rail. |
| `colors.coolEdge`, `colors.warmEdge` | a hex colour | The lit edges, which alternate from sheet to sheet. The cool one is also the focus ring. |

Fonts: Albert Sans for headings and reading, Martian Mono for dates, counts and the depth rail (both SIL Open Font License).

## Widths

- **Desktop (1280px):** the sheet being read stands at the left and the rest of the room recedes to the upper right. The rail names every sheet. A job or project comes forward beside its list.
- **Tablet (820px):** the sheet stands lower and the others rise above it like a staircase. The rail is ticks.
- **Phone (390px):** sheets are upright at 86 percent of the width, with 44px ticks down the edge. A job or project comes forward over its list. When a sheet has more text than fits, a swipe scrolls it to its end before the camera moves on.

## Without motion, scripts or 3D

- With reduced motion the camera does not travel: the view cuts from sheet to sheet with a short fade, there is no dust and no opening move.
- Without scripts, without 3D transforms, or on paper, the same sheets are dark cards down an ordinary page, with every job and project written out.

## Not done yet

- With reduced motion the view fades out and in again. A true cross-fade, both views at once, would need the room drawn twice.
- With a dozen sheets or more, some titles at the far end of the room overlap from the doorway and are faded there. The rail has them all (named on a desktop, ticks with spoken names on a phone and tablet).
- The words the design adds itself ("Experience", "Earlier", "Walk in") are in English.
