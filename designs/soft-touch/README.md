# Soft Touch

One pale surface, lit from the upper left. Everything on it is the same material pushed out or pressed in: a name plate, a handful of buttons, a display well and a rocker switch. Full brief: [063-soft-touch](../../briefs/063-soft-touch.md).

## What it shows

| Control | What the well shows | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| The name plate | It is always there | `basics.name`, `label`, `location`, and the first sentence of `summary` if it is 120 characters or fewer | never |
| About | A few paragraphs | the rest of `summary`, `extras.why` | nothing is left after the plate |
| Experience | Jobs as small keys, eight to a page. The held one shows its detail | `work` | there are no jobs |
| Projects | Raised tiles, five to a page. The held one sinks and tells its story | `projects` | there are no projects |
| Skills | Pills, each area in its own shallow well | `skills` | there are no skills |
| Education | A rating plate for each school | `education` | it is empty |
| More | Keys for "How I work", "Outside work", "What's next" and "Side project" | `extras.how`, `extras.outside` (or `interests`), `extras.next`, `extras.sideProject` | all are empty |
| Contact, the rocker | Nothing: the links come up beside it as keys, four to a page | `basics.email`, `url`, `profiles` | all are empty |

The first button with something to say is on when the page opens. The first job, project or note in a section is on when that section opens. A single job or project is simply shown, with no key to press. When nothing on the page can be held, the line about holding and the "Tap instead" switch are gone too. With nothing but a name and links, the plate and the rocker stand alone in the middle.

## What a visitor does

Holds things down. A button sinks under the finger for 450ms while an orange ring fills around it. Let go early and it springs back, and the line that says how it works nods. Hold through and it clicks, stays down and lights its lamp beside the word "on", and the button that was on bounces up. Keys, tiles, the pager and the rocker all work the same way. Holding the rocker again switches it off.

Enter, Space and screen readers never have to hold. The small "Tap instead" switch does the same for a mouse or a finger. Links are ordinary links.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `latch` | `"hold"` or `"tap"` | Whether controls have to be held when the page opens. The visitor can still change it with "Tap instead". |
| `sound` | `true` or `false` | A short, quiet click when a control latches. Off by default. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `more`, `contact` | Which controls there are, and the order of the buttons. |
| `labels` | a name for any of the sections, such as `{ "work": "Jobs" }` | What a control is called. A name longer than 12 characters moves from the button to beneath it. |
| `colors.surface`, `light`, `shade` | a six-digit hex colour | The material, its bright edge and its shaded edge. |
| `colors.text`, `quiet` | a six-digit hex colour | Words, and quieter words. One that falls under 4.5 to 1 on the surface is ignored. |
| `colors.lamp` | a six-digit hex colour | The lamps and the ring. |

Values that are not valid are ignored.

Fonts, all under the SIL Open Font License and served from your own site: Quicksand for labels, Nunito Sans inside the wells, and three rounded faces for other scripts, Nunito (Cyrillic), Baloo Bhaijaan 2 (Arabic) and Varela Round (Hebrew). Chinese, Japanese and Korean use a rounded face from the visitor's own device where there is one.

## Widths

- **Desktop (1280px):** the plate at the upper left, round buttons in two staggered rows under it, the well on the right and the rocker at the lower right. The page does not scroll; long words scroll inside the well. On a window lower than 700px the page scrolls instead.
- **Tablet (820px):** the plate across the top, square pads in one row, the well at full width, the rocker below.
- **Phone (390px):** pads of 96px in a three by two grid. With one, two or four pads the note stands beside them. The well is as tall as its words, and the links come up under the rocker.

Right-to-left résumés mirror the arrangement, and the light stays at the upper left. With reduced motion nothing bounces. Without scripts the controls are gone and every section stands open in its own well.

## How it is built

`Hold.jsx` is the one mechanism behind every control. It only keeps time; how deep a control stands is one registered CSS number, `--st-d`, from which `soft.module.css` works out both shadows, and the springs are CSS too. `model.js` turns the résumé into controls.

## Not done yet

- The brief's quiet text, `#6b7386`, reaches only 3.9 to 1 on the surface. It is `#5a6275` here, which reaches 5 to 1.
- The brief counts three to six buttons. A résumé with a name and one job has one, because a section with nothing in it gets no button.
- The rocker does not release the latched button. The links have their own place, so the well keeps what it was showing.
- On phones and tablets long text makes the well taller and does not scroll inside it, so there is no scroll area inside a scrolling page.
- The names of the notes under More, and the words "on", "off" and "Hold until it clicks", are in English whatever language the résumé is in. The section names can be changed with `labels`.
- Browsers without registered CSS properties (before 2024) show the controls up or down with no movement in between.
- Looked at only in Chrome.
