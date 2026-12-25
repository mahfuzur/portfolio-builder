# Quiet Luxury

A warm white page with almost nothing on it: one very large headline in Bodoni Moda, one plate in pale relief, and three or four short lines. Scrolling is a slow lens, so every scene is a little smaller as it arrives and a little larger as it leaves. Full brief: [055-quiet-luxury](../../briefs/055-quiet-luxury.md).

## What a visitor does

- **Scrolls, and the lens moves in.** A scene enters small, passes full size at its midpoint and goes on swelling as it thins out over the next one. The plate grows faster than the headline, so it seems nearer. Nothing moves by itself: when the hand stops, everything stops.
- **Reaches the end.** The push carries on into the last plate, a plain disc, until its tone fills the screen and becomes the ground of the contact scene.
- **Jumps by the numerals** along the hairline at the foot. Resting a pointer on one, or tabbing to it, shows the scene's name. The hairline darkens as far as the visitor has come.
- **Steps with the keyboard.** Space, the arrows and the page keys go one scene on or back (Shift and Space goes back), Home and End go to either end. Tabbing to a link brings its scene.
- **Presses "continue"** where a scene has more to say, and the rest opens in place. When it is longer than the screen it passes by while the headline stays.

## What it shows

| Scene | Comes from | Left out when |
| :--- | :--- | :--- |
| The name | `basics.name`; beside it the first sentence of `basics.summary`, then the rest; above it `label` and `location` | never; each text when it is empty |
| One per job, four at most | `work`: `position` as headline, `name` and years above it, `summary` and `highlights` | there are no jobs |
| One per project, five at most | `projects`: `description` and the first highlight; the other highlights and the keywords behind "continue". `extras.sideProject` counts as the last project | there are none |
| Also | the jobs and projects that are left, as a plain list in two columns: title, years and link only | nothing is left |
| Skills | `skills`, each area one wide-tracked line | there are none |
| Why | `extras.why`, `extras.how`, and `extras.outside` or else `interests`. The first of them that exists is the headline | all are empty |
| Education | `education`, with no plate | there is none |
| Contact | `extras.next` as the line, or the word "Contact"; `basics.email`, `basics.url` and `basics.profiles` as underlined words | all are empty |

A scene shows 60 words and four parts at most before "continue". `basics.image` is not used.

**Plates** are drawn in code: a folded sheet, fluting, a dish, a stair, nested arches, stacked layers, a pleated round and hanging cloth. A title's own letters decide its form and proportions, so the same title always gives the same plate, and no form returns until all eight have been seen. Tones are worked out from the way each plane faces the light, and an SVG lighting filter adds the paper's tooth.

**Headlines** are sized from their longest word before the page is built, on three lines or fewer where that can be done, so nothing jumps after loading.

## At three widths

- **Desktop:** headline lower left at up to 14vw, plate centre right, small text bottom right in a 28-character column.
- **Tablet:** the plate has the upper right, the headline runs the full width under it, and the small text stands below on the right.
- **Phone:** scenes keep their natural height, plate above and words below, and swell as they pass. Only the last scene is pinned. No text is under 16px. Numerals that do not fit slide sideways within their own strip and keep the present one in view.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `colors.field` | a hex colour, `#rgb` or `#rrggbb` | The page |
| `colors.ink` | a hex colour | Headlines and text |
| `colors.stone` | a hex colour | The dark side of the plates, and the hairline |
| `colors.shadow` | a hex colour | The middle tone of the plates, and the ground of the last scene |
| `colors.clay` | a hex colour | Links and the focus mark |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `extras`, `education`, `contact` | Which parts show. Their order is fixed. The name always shows. `extras` is the Why scene, the side project and the line on the last scene. |
| `plates` | for example `{ "Fernbank Studio": "stair" }` | Chooses a plate by headline, employer or scene address. Forms: `sheet`, `ribs`, `disc`, `stair`, `arches`, `layers`, `fan`, `cloth` |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors every scene when the résumé is mostly in a right-to-left script |
| `words` | see below | The page's own words, for changing or translating them |

Words: `also`, `experience`, `projects`, `sideProject`, `skills`, `why`, `how`, `outside`, `education`, `next`, `contact`, `email`, `website`, `visit`, `more`, `less`, `scenes`. The defaults are at the top of `model.js`.

Fonts: Bodoni Moda and Hanken Grotesk, with Noto Serif Display (Cyrillic, Greek, Vietnamese), Amiri (Arabic) and Frank Ruhl Libre (Hebrew) for headlines in other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Without motion or scripts

With reduced motion scenes stand at full size and follow one another, and the keys go straight from one to the next. Without scripts the page is the same long page, with every text open.

## Files

`model.js` turns the résumé into scenes, `fit.js` sizes headlines, `plates.jsx` draws, `lens.js` is the scrolling, `index.jsx` puts them together.

## Not done yet

- During a handover the plates melt through each other as the brief asks, but the words change places instead: one headline has gone before the next is readable. Two headlines at half strength in the same corner could not be read.
- Headlines in Chinese, Japanese and Korean use a Song or Mincho serif from the visitor's own computer. The open web fonts for these scripts come in a hundred or more files each.
- The brief keeps every headline at 9vw or more. Names keep to it as far as their longest word allows; a very long job or project title goes smaller, to stay near three lines.
- While a scene longer than the screen passes by, its scale rests.
