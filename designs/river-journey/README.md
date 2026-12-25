# River Journey

A river followed from a pool in the hills down to the sea, drawn like a hand-tinted survey sheet. It winds down one column, and the words stand on the inside of its bends. It starts a stride wide and grows broader with every year worked. Full brief: [182-river-journey](../../briefs/182-river-journey.md).

## What a visitor does

- **Scrolls, and so travels.** The oldest part of the story is at the top and the sea is at the foot. Scrolling quickens the current for a moment.
- **Follows a leaf.** It drops into the pool, rides down to the words being read, and turns there.
- **Touches the water.** A ring opens where it was touched and drifts downstream.
- **Watches side streams come in.** Each brings paler water, which curls into the river and takes about a screen to mix.
- **Sees the whole river in small** at the edge of a wide screen, with a frame round the part on show. Its ticks are links to the bends.

## What it shows

| On the sheet | Comes from | When there is nothing |
| :--- | :--- | :--- |
| The spring and its pool | `basics.name`, `label`, `location`, the first sentence of `summary` where the water first runs over stones | the name is always there |
| First bend | the rest of `summary`, `extras.why` | no bend |
| Footbridges over the upper stream | `education` | the spring runs straight on |
| A landing stage for each employer | `work`, oldest first | no bends for jobs |
| Side streams | `projects` | none |
| Quiet water, the last bend, with a pond that belongs to no river | `extras.how`, `outside` (or `interests`), `sideProject` | no bend |
| The delta, one channel for each group | `skills` | one mouth |
| The harbour wall and its light | `basics.email`, `url`, `profiles` | open sea |
| Out at sea | `extras.next` | open sea |

- **Up to ten jobs** have a bend each. With more, the oldest share: fifteen jobs make five bends of two and five of one.
- **More than four groups of skills** hang on three channels on a wide screen, one below another. On a phone every group always has its own channel.
- **A right-to-left script** swings the first bend the other way, moves the ribbon and the small river to the other side and aligns text to the right.

## What the river is made from

**None of this rates a period of the person's life.** The page says so too, at its foot.

- **Width is years worked, and nothing else.** At any point the channel is as wide as the years of `work` that lie before it. Two jobs at once count once, and a gap adds nothing. It reaches its full width, two fifths of the column at most, at 22 years, or at the whole length of the working life if that is longer. The clock is never read: a job that has not ended runs to the newest date found anywhere in the résumé. So a current job that began last, with nothing dated after it, does not widen the river yet. A date given only as a year counts from the middle of that year. **A job without dates adds no width**, and with no dates at all the river stays narrow all the way.
- **Bends make room for words.** They swing left and right in turn. A bend is as long as its text is tall, and the reach between two bends grows with the breadth of the water, because a broad river cannot turn as sharply. A long bend means there was more to say.
- **Side streams are projects**, all of the same width. Where one joins, the page says how far the résumé supports it:
  1. The job's own words name the project: "Named in the words about …".
  2. They only share years: "From the same years as …". The stream joins the job, or the time of study, that it shares most of its years with, and claims no more than that.
  3. Neither: it joins below the last job, under a line saying that the résumé ties it to no job.
- **The country is invented.** Hills, woods, fields, sandbars, stones and the coast come from the shape of the river and a number made from the résumé's words, so in a window of the same size the same résumé always has the same country. No real river or place is drawn or named.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `notes`, `skills`, `contact` | Which parts are on the river. Their order is fixed, from source to sea. `about` is the sentence at the spring and the first bend. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` runs from right to left when most of the résumé's letters do. |
| `leaf` | `true` or `false` | Whether a leaf rides beside the words. |
| `colors` | six-digit hex colours for `land`, `river`, `deep`, `bank`, `sand`, `ink` | The tints of the sheet. Headings are set in `deep` on `land`, and the words at sea in `land` on `deep`, so keep those two far apart. |
| `words` | for example `{ "education": "Utdanning" }` | The page's own words: `spring`, `about`, `why`, `education`, `experience`, `projects`, `stream`, `named`, `years` (both with `{name}` in them), `loose`, `notes`, `how`, `outside`, `side`, `skills`, `contact`, `next`, `email`, `website`, `now`, `key`, `touch`, and `stages` (read out by screen readers). |

Fonts: Alegreya and Alegreya Sans SC (SIL Open Font License), loaded at build time and served from your own site. Letters they lack use the visitor's own fonts, and labels in such a script are unspaced and of regular weight.

## Widths

- **Desktop (1280px):** a 760px column with country on both sides, and the small river at the edge.
- **Tablet (820px):** the river swings across nearly the whole sheet. Side streams are short, and there is no small river.
- **Phone (390px):** the river is a ribbon down one edge with shallow bends, and the words stand in one column of 270px beside it. Side streams cross from the other edge of the screen above their project, and the channels of the delta leave the same way.

## Getting around, and when something is missing

- **Keyboard:** the first `Tab` stops are links to the spring, every bend, the delta and the harbour. On a wide screen they are the ticks on the small river; on others they appear as a list.
- **Screen readers** get plain headings from source to sea. The drawing is hidden from them.
- **Reduced motion:** the water is drawn once with its flow lines still, and there is no leaf and no ring.
- **No WebGL:** the river is a plain blue shape with everything else in place.
- **No scripts:** every word is there beside a simple river, stretched to the text by the browser.
- The water stops when the page is hidden or out of view, and is drawn with fewer dots on a slow computer.

## Files

`model.js` turns the résumé into bends, widths and side streams. `course.js` reads where the words came to stand and lays the river round them. `draw.js` draws the land, the plain water and everything built on it. `water.js` moves the water, the leaf and the rings. `parts.jsx` holds the pieces of the page, among them the simple river for a page without scripts.

## Not done yet

- With more than four groups of skills, a wide screen has three channels and not one for each group.
- The page's own sentences are in English unless `words` replaces them.
- The numbered years lettered on the water are left out where the channel is too narrow for them, and on a phone also where a bend is short. They are always in the text beside it.
