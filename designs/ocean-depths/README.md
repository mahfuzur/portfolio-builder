# Ocean Depths

A dive from a bright waterline to the sea floor. The water darkens without a break as the page scrolls, and each depth zone holds one part of the person, with its own light and its own animals. Full brief: [135-ocean-depths](../../briefs/135-ocean-depths.md).

## What a visitor does

- **Starts at the surface.** The name floats in a moving waterline. The part of each letter below the line is bent by the water, and the person's first sentence wavers just under it.
- **Scrolls down.** Jobs hang in the sunlight zone and projects in the twilight zone, each beside open water where an animal swims. Far shoals, near jellies and one great whale pass at other speeds than the page. Text never moves.
- **Crosses into the dark.** The last daylight fades from the top of the screen while living lights come on one after another.
- **Holds still.** In the midnight zone every skill is a point of light carried by a small animal, with no name while the page moves. A moment after the scrolling stops they come closer, gather by kind and show their names. Scrolling scatters them.
- **Lands.** On the sea floor a lit research lander carries the links.

The gauge at the edge shows the depth in metres. Its marks are links to the zones, and a card's own depth is what the gauge reads as the card passes.

## What it shows

| Zone | Comes from | When there is nothing |
| :--- | :--- | :--- |
| Surface | `basics.name`, `label`, `location`, the first sentence of `summary`; then on plates the rest of it and `extras.why` | the name is always there |
| Sunlight, 0 to 200 m | `work`, newest highest | open water |
| Twilight, 200 to 1,000 m | `projects`, then `extras.sideProject`, each beside one of eleven animals | open water |
| Midnight, 1,000 to 4,000 m | `skills`, then `extras.how` | open water |
| Abyss, 4,000 to 6,000 m | `education`, then `extras.outside` (or `interests`) | open water |
| Sea floor, 6,000 m | `extras.next`, `basics.email`, `url`, `profiles` | the lander stands there without links |

- **An empty zone** becomes a short, unlabelled stretch of water, so the darkening stays even, and it has no mark on the gauge. The sea floor always has one, as the end of the dive.
- **No skills:** a few unlabelled lights drift in the dark.
- **More than forty skills:** each kind becomes a small shoal, and its names are listed under it.
- **Skill groups without keywords** become lights of one group without a heading.
- **A long name** takes up to three lines on a desktop and four on a phone. The last one sits on the water.
- **A name in a right-to-left script** moves the gauge to the left and aligns the text to the right.

The metres are a way to place things on the dive. They say nothing about the person. `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are shown. The order of the zones is fixed. `about` covers the sentence, `why`, `how`, `outside` and `next`; without it the name, label and place stay. |
| `life` | 0 to 1 | How many fish and specks there are. The animals beside cards, and the lights, always stay. |
| `metres` | `true` or `false` | Whether each card wears its depth. |
| `colors.surface`, `sunlight`, `twilight`, `midnight` | six-digit hex colours | The water from top to bottom. `midnight` is also the dark text and plates. |
| `colors.light` | a six-digit hex colour | The living lights, marks and link lines. |
| `colors.pale` | a six-digit hex colour | Pale text and plates, daylight and specks. |

Keep the water in order from light to dark: titles are dark in the first two zones and pale below them.

Fonts: Fraunces, Nunito Sans and Martian Mono (SIL Open Font License), loaded at build time and served from your own site. Letters they lack use the visitor's own fonts.

## Widths

- **Desktop (from 1100px):** cards hang left and right of a wandering line with the animals beside them. The gauge names each zone and its part.
- **Tablet:** two columns, the card about twice as wide as the water beside it. The gauge is narrower and names the zones only. The shoal has the lower half of the first screen to itself.
- **Phone:** each animal has a clear stretch of water above its full-width card. There are fewer animals and none on the nearest plane. The gauge is a 24px rail of dots, each with a 44px touch area.

## When something is missing

With reduced motion every animal holds its place, the skills are gathered and named from the start, and only the water changes. Without scripts or canvas the coloured water, all the text and the sea floor remain, with a dot of light for each skill. Movement stops when the page is hidden or out of view. A computer that draws slowly gets a lower resolution.

No animal is ever drawn over words: those beside a card stay in their own space, cards are nearly solid, and the canvas is cleared softly around titles and other bare text.

## Files

`model.js` turns the résumé into zones and depths. `colour.js` holds the colour of the water for both the page and the canvas. `animals.js` draws every animal. `scene.js` runs the canvas, the gauge and the gathering of the lights. `surface.js` moves the waterline, and `Floor.jsx` draws the sea floor and the lander.

## Not done yet

- Zone names and small headings ("Why I do this", "What comes next") are in English for every résumé.
- The brief does not say where a side project, working habits, life outside work or future plans go. They are in the twilight, midnight, abyss and sea-floor zones.
- After the eleventh project the animals begin again from the first.
