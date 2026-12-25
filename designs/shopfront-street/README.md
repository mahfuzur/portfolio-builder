# Shopfront Street

A row of small painted shops seen from the opposite pavement, with a plain figure in a long coat to walk along it. Each job is a shop, each project a market stall outside, and stepping up to a window reads everything in it. Full brief: [150-shopfront-street](../../briefs/150-shopfront-street.md).

## What a visitor does

- **Starts at the corner,** where an enamel plate carries the name and one sentence is lettered on the brick gable. With the first step the gable slides away behind a lamp post.
- **Walks.** At every door the figure turns to the glass and the lamp inside comes on. Rooftops and clouds pass at a third of walking pace; lamp posts, a tree and a bicycle in front at one and a half times.
- **Steps up to the glass.** The window grows until it fills the view: a card, and goods on a shelf with a ticket on each. "Step back" returns to the pavement, "Walk on" goes to the next door and looks in there.

| | Keyboard | Mouse | Touch |
| :--- | :--- | :--- | :--- |
| Walk | Hold the right or left arrow | Hold a button on either half, or turn the wheel | Hold either half |
| One door on | Tap an arrow key, or Tab | The arrows beside the dots, or a click on open ground | The arrows, a tap on open ground, or a swipe |
| Look in | Up, or Enter | Click the window | Tap the window |
| Step back | Escape | Step back | Step back |
| Skip along | Home and End, or Tab to the dots | The dots | The dots |

Let go anywhere and the figure walks on to the next door, so it never stops between two. The wheel is given back to the page at either end of the street, and on a window too short for the street the page scrolls first. A finger moving up or down is always left to the page.

## What it shows

| On the street | Comes from | Not there when |
| :--- | :--- | :--- |
| Corner house: plate and gable | `basics.name`; the first sentence of `summary` (over 170 characters, `label` instead; with neither, the newest job) | the name is always there |
| Notice by the first door | `label`, `location`, `summary`, `extras.why`, `extras.how`, `extras.outside` (or `interests`) | all are empty |
| A shop for each job, newest first | `work`: `name` on the board, `position` on the hanging sign, years over the door, up to five `highlights` as goods; the rest, `summary` and `url` on the card inside | there are no jobs |
| Market stalls | `projects`, outside the shop of their job | there are none |
| Market square | projects that match no job, and `extras.sideProject` | there are none |
| General store | `skills`: a shelf for each group, a jar for each keyword. Groups without keywords share a shelf. | there are none |
| The oldest house | `education`: certificates in the window, the earliest year on the date stone | there is none |
| A shop still being painted | `extras.next`, written in the whitewash | it is empty |
| Noticeboard and post box | `email`, `url`, `profiles` | the board goes when all are empty; the post box stays |

**Which shop a stall stands outside.** The job whose text names the project, or that the project names; failing that, the job the project began in. A project with no date and no such mention goes to the market square, because nothing in the résumé says where it belongs.

**Shops differ by paint, roof, door and awning, never by trade.** The goods are parcels, jars, boxes, tins, vases and framed cards, chosen by their place in the row.

**Long names** are set smaller, then condensed, then on two lines on the board. The board inside always has the name in full.

A project or a school with no end date shows its first year alone; only a job without an end is "now".

`basics.image` is not used: nobody's photo hangs in a window.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `next`, `contact` | What stands on the street. Leave one out to drop it. The order is fixed, and the corner house is always there. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | Which way the street runs. `auto` follows the script of the name: for Arabic or Hebrew it starts at the right-hand corner and the figure walks left. |
| `colors.cream`, `brick`, `green`, `gold`, `navy`, `ink` | a hex colour | The six paints. Every other tint is mixed from them. Dark letters stand on cream and gold, light letters on the other four. |

## Widths

- **Desktop (1280px):** the corner house and the first shop together; four plots in view along the way. Caption, dots and keys share one line.
- **Tablet (820px):** one large shop and the start of the next, the figure further left, the caption and the dots on two lines.
- **Phone (390px):** one shop fills the width and the corner house narrows to fit. Windows open to the whole screen, each thing beside its ticket. The strip of dots slides sideways to follow the walk.

## If scripts do not run

The first screen is the same picture. Below it every window is written out as a card, one under another, and the dots, windows and button are links to those cards. With reduced motion all planes move together, the figure glides without its walk, the sign does not swing and windows fade instead of growing.

## Fonts

Bungee and Bungee Shade for the boards, Asap for tickets and cards (SIL Open Font License), Yellowtail for signs and glass (Apache License 2.0). Noto Sans, with its Arabic and Hebrew families, writes scripts those lack. All are loaded at build time and served from your own site.

## Not done yet

- The shade layer of Bungee has Latin letters only. Boards in other scripts get a plain painted shadow, and Chinese, Japanese and Korean use the visitor's own font.
- The design's own words ("About", "Skills", "Look in the window") are English only.
