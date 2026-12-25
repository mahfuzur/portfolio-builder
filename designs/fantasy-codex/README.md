# Fantasy Codex

A clasped book of lore that turns out to be about someone living. The clasp lifts, the cover swings away, and a painted landscape stands up from back to front behind a gilded frame of vellum. Six ribbons hang from the frame: each opens a page and carries the painting on to another country. Full brief: [093-fantasy-codex](../../briefs/093-fantasy-codex.md).

## What it shows

| Ribbon | Painting | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| Hero | a walled town at first light | the shield (see below), `basics.name`, `basics.label`, `basics.location`, `basics.summary` (its first sentence stands under the name), then `extras.why`, `extras.how`, `extras.outside` (or `interests`) and `extras.next` | never; each part goes when it is empty |
| Chronicle | a long road at noon | `work`, newest first, each with a red initial. Past a dozen posts a line of years stands at the top | there are no jobs |
| Deeds | a high pass and its bridge at evening | `projects`, each with a small painting made from its name, then `extras.sideProject` | both are empty |
| Abilities | a deep wood | `skills`, each group under a painted device. Words only: no bars, no levels | there are no skills |
| Origin | a village at harvest | `education`, oldest first, and the first job if it came after | there is none |
| Send word | a harbour at night | `basics.email`, `basics.url`, `basics.profiles` | all are empty and no allies are set |

A page with nothing to hold has no ribbon, and the others close up. The titles speak like a legend; a plain word in italics under each says what it is, and the text is the résumé's own.

## The shield

Click the shield, or press Enter on it, and it turns over and comes forward to show its blazon: what each sign and colour stands for. Escape turns it back.

The shield carries up to three initials and one or two of twelve signs: `star`, `tree`, `key`, `wave`, `book`, `sheaf`, `tower`, `quill`, `hammer`, `lantern`, `wheel`, `mountain`. By itself it picks the two signs the résumé's words call for most (English words only) and the blazon quotes the words that chose them, so it never claims anything the résumé does not say. When nothing matches it carries the star, and says so.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `titles` | `"legend"` or `"plain"` | Plain gives the ribbons and pages the usual names: About, Experience, Projects and so on. |
| `opening` | `true` or `false` | Whether the clasp and cover are shown when the page loads. Any key or press skips them. |
| `sections` | any of `work`, `projects`, `skills`, `education`, `contact` | Which ribbons hang. Hero always does. The order of the book does not follow this list. |
| `shield.charges` | one or two of the twelve signs | Your own choice of signs instead of the ones read out of the résumé. |
| `shield.reasons` | one or two sentences | Why you chose each sign, in your words, printed in the blazon. |
| `allies` | a list of `{ "name", "relation", "url" }` | Colleagues or referees, with their consent. The last ribbon is then called Allies. |
| `colors` | `vellum`, `ink`, `gold`, `lapis`, `vermilion`, `forest`: a hex colour, `#rgb` or `#rrggbb` | The page, its text, the gilding, and the three colours of the ribbons, shield and frame. The blazon stops naming a colour you have changed. |

## Widths

- **Desktop (1280px):** a frame 720px wide in the middle, the painting on every side of it. The painting leans away from the pointer, near layers by 40px and far ones by 4px.
- **Tablet (820px):** the painting stands above the page as a wide panorama and the frame fills the rest, with larger text and pictures. It drifts a little as the page is read.
- **Phone (390px):** a painted band above, the page at full width with a slimmer frame, and the ribbons hanging from its foot as a fixed row. Names stack, and the pictures of the deeds lie across the page. The painting is still, except when it travels to another page.

A page longer than its frame scrolls inside it, and "Read on" moves it along. Each page has its own address, such as `#deeds`.

With reduced motion there is no opening, no lean and no travel. Without scripts all the pages follow one another as one long sheet of vellum under the first painting, with the blazon printed below the shield.

## How the paintings are made

Everything is drawn in code, and nothing is taken from an existing game or book. `brush.js` is the paintbox (hills, trees, towers, clouds, gold hatching), `scenes.js` the six landscapes and the small pictures, `Knot.jsx` the interlaced gold, `Charge.jsx` the signs. The same seed always gives the same picture. Only the first scene is in the page's HTML; the others are painted in the browser one at a time. `grain.webp` and `vellum.webp` are generated noise.

## Fonts

Cinzel, Cinzel Decorative, EB Garamond, and Noto Serif, Noto Naskh Arabic, Noto Serif Hebrew, Devanagari and Bengali for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Not done yet

- The résumé has no field for colleagues or referees, so allies come from the settings, and the sample shows "Send word" alone.
- The brief imagines a shield that knows family stories. A résumé does not hold those, so they appear only when written in `shield.reasons`.
- The pages' own sentences are in English in every language, and the signs are matched to English words.
- Chinese, Japanese and Korean text uses the reader's own serif, because the open ones run to many megabytes.
- The colour settings do not repaint the landscapes.
