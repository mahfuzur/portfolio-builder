# Bento Grid

A tray of rounded pastel tiles packed like a lunch box. The largest says who this is; the others hold the current job, projects, skills, a city and the ways to get in touch. The visitor decides what deserves space. Full brief: [066-bento-grid](../../briefs/066-bento-grid.md).

## What a visitor does

- **Moves a tile.** Drag any tile; the others make room while a dashed outline shows where it will land. On a touch screen, hold a tile for a moment first, or drag the small cross. Tapping the cross lifts the tile, and the next tap says where it goes.
- **Gives a tile more or less room.** The arc in its corner steps through four sizes, or can be pulled. A small tile is a title and a pictogram, a medium one adds a line and the latest item, a large one has the list.
- **Reads everything.** A tap on a tile, or "More", opens it across the whole width with every line the résumé has. Close it with the cross or Escape and the tray is as it was.
- **Comes back.** The arrangement is kept in the browser. "Reset", which appears once something has changed, brings the person's own layout back.

With a keyboard: Tab to a tile, Space to lift it, arrows to move it, Space to put it down, Escape to cancel, plus and minus to change its size. Every move is announced to screen readers, and the reading order stays the same however the tiles stand.

## What it shows

| Tile | Comes from | Left out when |
| :--- | :--- | :--- |
| Name and emblem | `basics.name`, `label` and the first sentence of `summary`. Opened: all of `summary`, then `extras.why`, `how`, `outside` (else `interests`) and `next` | never |
| Experience | `work`: the newest job; large, up to six with their years; opened, all of them with summaries and highlights | there are no jobs |
| Up to three projects | `projects` 1 to 3: name and years, then description, highlights, keywords and link | there are none |
| More work | every project after the third, and `extras.sideProject` | there are neither |
| Skills | `skills`: five keywords when small, one from each area in turn; all by area when large | there are none |
| Education | `education`: subject and school, then the years and earlier schools | there is none |
| City | `basics.location` on streets that are nowhere, and the local time when it is certain | there is no city |
| Contact | `basics.email`, `url` and `profiles` as round buttons; with room, their addresses | there are none |

The emblem is a small packed tray holding the initials; the name decides how it is divided. The project pictograms are neutral figures picked by the project's name, not drawings of its subject. `basics.image` is not used.

When a part is missing the tray packs itself again, and the last tile that can stretch closes any gap.

## The clock

A résumé does not say which time zone a city is in, so nothing is guessed. The time shows only when:

1. `timeZones` in `design.json` names the city, or
2. `basics.location.countryCode` is a country with one time zone, or with a zone that carries the city's name (this needs a browser that can list a country's zones).

Otherwise the tile shows the place alone.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `tiles` | a list of `{ "tile", "desktop", "tablet", "phone" }` | The person's own layout: which tiles there are, the order they are packed in, and their size at each width: `"1x1"`, `"2x1"` (wide), `"1x2"` (tall) or `"2x2"`. Remove a line to hide a tile. Tiles: `about`, `work`, `skills`, `contact`, `project-1`, `project-2`, `project-3`, `location`, `education`, `more`. `about` is always there. |
| `timeZones` | a map from a city to a zone, such as `{ "Port Halden": "UTC" }` | The clock on the city tile. It is ignored when the résumé's city is another one. |
| `colors.ground`, `ink`, `butter`, `mint`, `lavender`, `blush` | a hex colour | The page, the text and dark tile, and the four fills. Keep the fills light: the text on them is `ink`. |

Fonts: Bricolage Grotesque for the name and titles, Albert Sans for the rest. Both are open licensed, loaded at build time and served from your own site. Scripts they lack use the reader's own system font at the same size.

## Widths

- **Desktop (1280px):** four columns, the whole tray in about one screen. The corner arc is always there; the cross shows on hover and focus.
- **Tablet (820px):** three columns with Experience as a tall tile and the second project wide. The cross and arc are always there, 44px each.
- **Phone (390px):** two columns, name first. Small tiles drop the word before a project's years, and contact tiles show names without addresses until there is room.

A name in a right-to-left script fills the tray from the right. With reduced motion tiles change places at once and the opening is skipped. Without scripts the tray is a still grid with everything written out.

## How it is made

`model.js` turns the résumé into tiles. `pack.js` is the tray: packing, making room, closing gaps. `contents.jsx` is what a tile says at each size, `fit.js` cuts only at whole lines, `marks.jsx` holds the drawings, and `index.jsx` the hand, the keys and the memory.

## Not done yet

- The titles of the parts, the hints and the buttons are in English whatever language the résumé is in.
- A tile cannot be moved while it is open across the whole width; close it first.
