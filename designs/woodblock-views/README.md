# Woodblock Views

A numbered series of up to six woodblock prints of one arched bridge: at dawn, at noon, on market day, in rain, under snow, by moonlight. Each print is one part of the résumé, and each is printed as you arrive at it, one block of colour after another. Full brief: [174-woodblock-views](../../briefs/174-woodblock-views.md).

## What a visitor does

- **Changes the view** with the left and right arrow keys, the drawn arrows in the margin, a thumbnail, or a sideways swipe. A blank sheet slides in and is printed: blue, persimmon, green, then the key block with every outline and word, and last the seal. It takes 1.4 seconds the first time and 0.6 after that.
- **Steps through a view** with the up and down arrow keys or the arrows beside the text. Only the text is inked again. In the second view a traveller in a red coat walks a little farther over the bridge with every job, and in the third a banner moves to the stall of the project being read.
- **Watches the series fill up.** A thumbnail is an outline until its view has been printed.
- Home and End go to the first and the last view. Each view has its own address, such as `#skills`.

For a résumé written in a right-to-left script the pictures are turned over, the title box and the name change sides, and the arrows and the swipe run the other way.

## What it shows

| View | Comes from | No print when |
| :--- | :--- | :--- |
| The bridge at dawn | `basics.name` down the tall panel; `label`, `location`, `summary`; then a step each for `extras.why`, `how`, `outside` with `interests`, `next` | never; without any of these texts it is the picture and the name |
| Travellers at noon | `work`, one job a step | there are no jobs |
| Market day by the bridge | `projects`, then `extras.sideProject`; a stall for each, up to six, and the banner starts again at the first after that | there are none |
| The bridge in rain | `skills`, groups side by side; skills without keywords share one list | there are none |
| The bridge under snow | `education`, four to a step | there is none |
| The bridge by moonlight | `basics.email`, `url`, `profiles`, six to a step | there are no links |

The views are renumbered to fit, so two parts read "view one of two". A step holds about 80 words; a longer item goes on in a further step marked "continued", so nothing is cut. Past twenty jobs or projects the last step lists the rest by name, with dates and links but without their descriptions. `basics.image` is not used.

The seal takes the first letter of up to four words of the name, or the first four characters of a name in Chinese, Japanese or Korean writing. The pictures are generic: apart from the number of stalls and the two things that move, they do not depend on the person.

## How it is printed

`views.js` composes the six pictures from the things in `motifs.js`; `carve.js` turns points into flat areas and into key lines that swell and taper. Every view is four blocks, one for each ink. Whatever stands in front is first cut away from all four, then inked, and the blocks are multiplied on to the paper, so colours overlap only where two inks really meet. Nothing is random: the server and the browser draw the same lines.

The compositions are original. They follow the technique of colour woodblock printing (flat colour, key line, graded sky, title box, seal) and copy no print, series or artist. The seal and title boxes carry only the person's initials and the names of the views.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which views are in the series, and their order. `about` carries the name and always comes first. |
| `titles` | an object such as `{ "skills": "The bridge in a storm" }` | Another name for a view in its title box. |
| `seal` | text, up to 4 characters | Replaces the initials in the seal. |
| `printing` | `"full"`, `"none"` | `"none"` shows every print finished, for everybody. Visitors who ask for reduced motion always get that. |
| `colors.blue`, `colors.persimmon`, `colors.green`, `colors.seal` | a six-figure hex colour | The three inks as they look on the paper, and the seal. |

Fonts: Kaisei Tokumin and Crimson Pro, with Noto Serif, Noto Naskh Arabic and the Hebrew, Devanagari and Bengali cuts of Noto Serif for scripts those lack. All SIL Open Font License, served from your own site.

## Widths

- **Desktop (1280px):** the whole wide picture, the text across the calm water, road or snow at its foot, big arrows in the side margins, labelled thumbnails below.
- **Tablet (820px):** an upright print of the middle of the view, taller, with more water or snow below the bridge for the text. The arrows stand on either side of the thumbnails.
- **Phone (390px):** a small upright print, then arrows and thumbnails in one row, then the text on the bare paper. With hardly any text the print takes most of the screen.

A phone on its side puts print and text next to each other. Low laptop windows and large screens have their own sizes.

Without scripts all six prints stand one under another, each followed by everything it has to say.

## Not done yet

- The design's own words (section names, view titles, "view two of six", "continued") are English. Only the view titles can be changed in the settings.
- In a low laptop window (about 640px) the text covers the lower part of the scene, such as the counters of the stalls.
- A list of the rest longer than about thirty entries scrolls inside its panel on desktop.
