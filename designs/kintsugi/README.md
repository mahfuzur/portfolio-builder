# Kintsugi

A celadon bowl on a dark linen cloth, seen from straight above. Its foot is in place, with the person's name pressed into it. The rest lies around it in shards, each one a period of their working life. As the shards are joined, the cracks between them fill with gold, and each line of gold between one period and the next can be read. Full brief: [172-kintsugi](../../briefs/172-kintsugi.md).

Kintsugi is the craft of mending pottery with lacquer and powdered gold. The bowl, its crackle, the shards and the gold are drawn in code from the résumé. The page says nothing about what the craft means for the person, and never calls a seam a loss, a failure or a repair of anything in their life: it gives titles, places and years.

## What a visitor does

- **Joins shards.** Drag one towards its place: it turns the right way round and seats itself. Or just press it.
- **Reads a seam.** Once two periods are both in, the year appears where their gold meets the rim. Press the year, or the gold, and the slip says what came before and what came after.
- **Reads straight through.** "Next" on the slip goes through everything in order and joins each shard on the way. "Mend it all" joins the whole bowl. "Read as a list" gives every word on one page.

The first two shards go home by themselves shortly after the page opens, to show what the shards do. When the last one is in, every seam brightens in turn round the bowl, and then all of them hold for a moment.

| Keyboard | |
| :--- | :--- |
| Tab | goes through the shards in date order, and to each seam once it can be read |
| Enter or Space | joins the shard, or opens the slip |
| Escape | closes the list |

## What a shard is, and what a seam is

| On the cloth | Comes from | Left out when |
| :--- | :--- | :--- |
| The foot, and the first note on the slip | `basics.name`; first sentence of `summary`, `label`, `location`, the rest of `summary`, `extras` (`outside`, or else `interests`) | never (its empty lines are) |
| A large shard | one job in `work`, clockwise from the top, oldest first. At most sixteen: the older ones become one shard, "Early years", that lists them | there are no jobs |
| A shard beside the foot | one entry in `education`, next to the job that came after it. At most six, the older ones in one | there is none |
| A chip in the rim | one entry in `projects`, in the edge of the job that names it or that it names, or else of the job that shares the most months with it. The slip says which | there are none |
| The shard "More projects" | projects that no job can be found for. It claims no job for them | every project has a job |
| Words along the blue band | `skills[].keywords`, or the group's name. As many as fit; the slip and the list have all of them | there are none, and the band is only painted |
| The clay disc | `basics.email`, `url`, `profiles` | all are empty |

- **A seam** is the crack shared by two periods that follow each other. Its year is the year the later one began. The slip gives both titles, places and dates, the first sentence of each summary, and which projects are dated to that year. It adds one line only where the names themselves show it: the same place under a new title, the same title at a new place, or back at a place that came earlier. If the first period was still going on, it says so.
- **The other cracks** fill with gold too, but have no year and cannot be read, because they are not changes: round the foot, round the chips, and the one at the top where the newest shard meets the oldest.
- **The shape of a crack, the size of a shard and the crackle mean nothing.** They come from the letters of the name, so a page always looks the same.
- With only a name the bowl is whole, and has no shards at all. With courses and nothing else, the courses are the large shards.

`basics.image` is not used.

## Settings

Edit `design.json` in this folder. Values that are not valid are ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"pieces"` or `"mended"` | `"mended"` opens with the bowl whole. The visitor can still lay it out in pieces. |
| `seams` | `{ "Place name": "A line in your own words." }` | What you want to say about a change. The key is the employer or school that the seam leads to, as it is written in the résumé. If you were there twice, add the year: `"Place name, 2016"`. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which parts are shown. Their order is fixed. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` turns the page round when the name is in a right-to-left script: shards run anticlockwise and the slip is on the left. |
| `colors` | `cloth`, `glaze`, `band`, `gold`, `goldLight`, `text`: six-digit hex colours | The palette. `text` is also the paper of the slip. |

Fonts: Shippori Mincho for the name, the slip and the band, M PLUS 1p for labels and controls, with the matching Noto faces for Greek, Cyrillic, Arabic, Hebrew, Bengali, Devanagari and Chinese. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** shards lie around the bowl's outline, the slip and the controls are at the right.
- **Tablet (820px):** the cloth is above. The slip lies below it, wide and low, with a seam's two periods side by side.
- **Phone (390px):** the bowl fills the width, the slip is under it, and loose shards wait in a tray along the bottom. A tap sends one home; nothing is dragged.

Nothing scrolls but a long slip, the tray and the list.

## How it runs

`model.js` turns the résumé into periods, chips and seams. `geometry.js` makes the cracks first, each one once; a shard is whatever they enclose, so neighbours always fit. `scatter.js` finds room for the loose shards. `paint.js` paints the linen, the glaze and the gold, and `engine.js` moves them. Nothing is drawn while nothing moves.

With reduced motion the bowl is mended from the start and the gold shines steadily; "Lay it out again" still works, without movement. Without scripts the page is a drawing of the mended bowl (`StaticBowl.jsx`) above the full list. The list is also what is printed.

## Not done yet

- The brief asks for a maker's seal. A seal with an invented mark would be a false signature, so it is a plain clay disc with the word "Contact" pressed into it.
- A résumé has no field for a person's own line about a change, so it is a setting (`seams`).
- The brief leaves every shard to the visitor. Here the first two join by themselves, when there are three or more.
- The shard "More projects" comes on top of the sixteen the brief allows for work, so a bowl can hold seventeen.
- A long name breaks into three lines on the foot when that lets it be written larger.
- Words on the band, and the titles on the glaze, are crossed by the gold in places or shortened to a year on narrow shards. The slip has them whole.
- With many projects in one shard its rim may hold fewer chips than projects. The last chip then stands for the rest.
- The page's own words are in English whatever the résumé's language.
