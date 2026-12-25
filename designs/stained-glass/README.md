# Stained Glass

A tall leaded window at night. The pointer is a lamp behind it: wherever it goes, ruby, cobalt, amber and green light up around a pale inscription, and the same colours fall on the flagstones in front. Full brief: [171-stained-glass](../../briefs/171-stained-glass.md).

## What a visitor does

- **Watches first light.** One slanting beam crosses the window in two and a half seconds and comes to rest on the name. Any move hurries it along.
- **Moves the lamp.** The nearest pane is lit fully, its neighbours partly. Titles can be made out in the dark; the stories need the light.
- **Clicks or taps a pane** and it stays lit when the lamp moves on. Again, and it follows the lamp again. The name starts lit.
- **Looks at the floor.** Each lit pane throws its own patch, the top pane farthest out. Patches lean away from the lamp, stretch when it is low and shorten when it is high, and mix where they overlap.
- **Lights every pane**, or puts out the lights, with the switch on the sill.
- **Uses the keyboard.** Tab lights a pane and brings the lamp to it, Enter keeps it lit.
- **On a phone or tablet** the finger is the lamp. When it lets go, the lamp drifts to reading height and stays there while the page scrolls. Anyone who scrolls before moving the pointer gets the lamp there too.

## What it shows

| Pane | Comes from | When empty |
| :--- | :--- | :--- |
| Broad amber pane at the top | `basics.name`, `label`, `location`, the first sentence of `summary` in larger letters; beside it the rest of `summary`, `extras.why`, `extras.outside` (or `interests`) and `extras.next` | always there with the name |
| Tall cobalt pane | `work`, each job under its painted years; after ten jobs, one line each | plain glazing |
| Two ruby panes | `projects`, in order, divided so both are about equally full, then `extras.sideProject`. A single project gets one wide pane | plain glazing |
| Green pane | `skills`, a piece of glass for each group; `extras.how` above them | plain glazing; `extras.how` moves to the top pane |
| Narrow cobalt pane at the foot | `education`, one line each | plain glazing |
| Round pane in the arch | `basics.email`, `url`, `profiles`, named by network. It holds eight; more go in the top pane | a rosette |

Plain glazing is diamond panes with no title. It takes light and colours the floor like the rest. A pane with more room than its words need is glazed below them. The person's name decides which piece gets which shade, so the same person always gets the same window. `basics.image` is not used: the brief asks for no photo.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts show. One left out becomes plain glazing. Without `about` the name stays alone. |
| `lit` | the same words | Panes that have a light fixed behind them from the start. `projects` lights both ruby panes. |
| `dawn` | `true` or `false` | Whether first light crosses the window when the page opens. |
| `titles.<part>` | text | The titles, `titles.more` being the second ruby pane. |
| `colors.stone`, `inscription`, `ruby`, `cobalt`, `amber`, `green` | a hex colour (`#abc` or `#aabbcc`) | The wall and floor, the pale glass, the four coloured glasses. An inscription glass too dark for dark paint, or a stone too light for pale letters, is ignored. |

Fonts: Almendra for the name and titles, Source Serif 4 for the inscriptions, with Noto Serif and its sister faces for scripts they lack (all SIL Open Font License), loaded at build time and served from your own site.

## Three widths

- **Desktop (1280px):** a wide window under a flattened arch. The tall pane stands beside two ruby panes and the green one.
- **Tablet (820px):** two columns, the ruby panes over each other beside the tall one, the green pane across the full width.
- **Phone (390px):** one pointed lancet, pane under pane. Under each lies a stone ledge that takes that pane's colour, in place of the floor.

On desktop and tablet the floor stays at the foot of the browser window, in front of the glass, so its colours are always in view. In a very low window it moves to the end of the page.

## How it works

`glass.js` cuts the window: it measures nothing itself, but from the places of the panes makes every piece, lead line and stone, and paints them on a canvas. `light.js` lights that painting with WebGL, and throws a small copy of it on the floor. It draws only while the light is changing. All text is ordinary text above the canvas.

- **Reduced motion:** no beam, no lamp, every pane evenly lit.
- **No scripts, or no WebGL 2:** the window is drawn with plain CSS, lit, in simpler patterns.
- **Right-to-left names** mirror the window and the first light.

## Not done yet

- On a phone, parts that are empty are left out instead of glazed, except the last one, so that nobody scrolls past glass with nothing on it.
- The brief puts the skill groups on the border pieces of the green pane. Here they are pale pieces set among the green ones, inside the border, because the brief also asks that text never stands on coloured glass.
- The titles, the hint and the switch are in English. The titles can be changed in the settings.
- The window without a canvas has one simple diamond pattern in every border, and a round-headed arch on a phone.
