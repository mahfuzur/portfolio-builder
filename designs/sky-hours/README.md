# Sky Hours

One day of sky over a thin strip of land. The sun is the control: drag it along its arc and the day goes from dawn to night, with another kind of cloud and another chapter at each hour. Full brief: [185-sky-hours](../../briefs/185-sky-hours.md).

The sky, the clouds and the land are drawn in code. The land is no real place.

## The hours are only an order

Which hour holds which part of the résumé is a way of putting the page in order, and nothing more. Noon is not a high point and night is not an ending. The sky says nothing about how any period of the person's life went, and neither does the size of a cloud.

| Hour | Sky | Comes from | Not there when |
| :--- | :--- | :--- | :--- |
| 6 am | low mist, the sun half up | `basics.name`, `label`, `location`, `summary`, `extras.why` | always there |
| 9 am | small separate clouds, one for each place of study | `education` | it is empty |
| Noon | tall heaped towers, one for each job | `work` | it is empty |
| 3 pm | rippled rows, one for each project | `projects`, then `extras.sideProject` | both are empty |
| 6 pm | long high streaks, one for each skill group | `skills`, `extras.how` | both are empty |
| 10 pm | stars and a moon | `basics.email`, `url`, `profiles`, `extras.next`, `extras.outside` (or `interests`) | all are empty |

An hour with nothing in it has no mark. The sun still passes through it, and the colours run on unbroken.

**What shapes a cloud**

- **A tower** has one top for each line there is to read about the job (the paragraphs of its summary and its highlights), from one to five. The heights differ by chance.
- **A row** has one small lozenge for each letter of the project's name and a gap for each space, up to 32.
- **A streak** has one lock of hair for each skill in the group, up to six.
- Everything else comes from a random number generator started with the name of the job, project, skill group or school. The same résumé always gets the same clouds, and another résumé gets others.

`basics.image` is not used, as the brief asks.

## Getting around

- **Drag the sun.** The sky follows it. Let go between two hours and it settles on the nearer one.
- **Press an hour** on the land, or its mark on the arc.
- **Arrow keys:** left and right move one hour. With the sun focused, up, down, Page Up and Page Down do the same, and Home and End go to the first and last hour.
- **Mouse wheel**, or a **swipe** sideways, moves one hour.
- **Press a tower or a row** to read that job or project, or use the two arrow buttons under the text. On a phone each tower carries its first year (or its number), because a name does not fit.
- **Tab** through the page and the day follows the focus.
- The address keeps the hour (`#experience`), so an hour can be linked to.

## Any résumé

- **More than six jobs** are spread over three stops: eleven, noon and one. The middle of the arc widens to make room.
- **Long text** scrolls inside its hour and fades where it goes on.
- **The name** takes at most three lines and gets smaller before it breaks a word.
- **A name in a right-to-left script** mirrors the page: the sun comes up on the right and the arrow keys change sides.
- **Contact links** stand under the arc on a wide screen when they fit on one line, and otherwise above it.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `contact` | Which parts have an hour. The order is fixed. Without `about` the first hour has only the name, label and place. |
| `opening` | `true`, `false` | The sunrise when the page opens. |
| `drift` | `0` to `3` | How fast the clouds drift. `1` is a few pixels a second, `0` holds them still. |
| `colors.dawn`, `noon`, `dusk`, `night` | hex colours | The four sky colours. Every other hour is mixed from them. |
| `colors.cloud` | a hex colour | Clouds, stars, the moon, and light text. |
| `colors.land` | a hex colour | Land and dark text. |

Text takes `land` or `cloud`, whichever stands out better against the sky of its hour. With the colours here, all text was measured at 4.5:1 or more at every hour. With your own colours, check that again.

Fonts: Spectral and Work Sans (SIL Open Font License), loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Motion

- The sky never moves faster than the whole day in about three seconds, however fast the sun is dragged, so it cannot flash.
- With reduced motion there is no sunrise and nothing drifts. While the sun is dragged the sky waits, and when it is let go the old sky fades into the new one.
- Drawing stops when the page is out of sight.

## Widths

- **Desktop (1280px):** text on the left, clouds on the right, the arc below both.
- **Tablet (820px, upright):** text at the top, a band of clouds under it, then the arc.
- **Phone (390px):** the same order with a flatter arc. The hours on the land lose their chapter names.

Without scripts the chapters stand one under another on a dawn-coloured page, with every job and project written out. The land stays at the foot of the window and its hours are links.

## Where it departs from the brief

- **The moon has a short arc of its own.** The brief has the moon take over the sun's arc after sunset. Here the sun's arc ends on the horizon at six in the evening, and a second piece of the same dotted line rises beside it to ten at night. That way the control always moves in one direction.
- **The arc stays low**, under the text, so that the sun never crosses the words.
- **Clouds sway** round their place instead of crossing the whole sky, because each one belongs to a job, a project, a skill group or a school, and would otherwise pass behind the text.

## Not done yet

- The design's own words ("Noon", "Experience", "What I want next") are English, also on a mirrored page.
- On a phone or an upright tablet a cloud can only be pressed while it is at least 44px across (a tower) or high (a row). With about five projects or more on a phone, or more than about 20 jobs, use the arrow buttons under the text: they always reach every entry.
- On a phone on its side there is only room for a few lines of text at a time.
