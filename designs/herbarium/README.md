# Herbarium

An open folder from a plant collection. Each job and project is a pressed plant taped to its own sheet, with a typed label in the corner and the collector's notes on the sheet facing it. The leaves lie folded; look closely at one and it opens, and its note is written at the other end of a hairline. Full brief: [127-herbarium](../../briefs/127-herbarium.md).

## What a visitor does

- **Looks closely.** Point at a leaf, a flower or a root, reach it with Tab, or tap it. It opens in 0.3 seconds, stays open, and its note appears on the facing sheet. The brown mark on the paper shows how far a folded leaf will reach.
- **Opens everything at once** with "open all" beside the label. The other sheets are then open too, until "fold all".
- **Turns to another sheet** by the tabs along the bottom edge, the line at the foot of the notes, or the left and right arrow keys. Hovering a tab, or reaching it by keyboard, holds up a small copy of its sheet first.

Every sheet has its own address, such as `#projects-2`.

## What it shows

| Sheet | Comes from | Left out when |
| :--- | :--- | :--- |
| About: a sprig | Label: `basics.name`, `label`, `location` and the first sentence of `summary`. Facing: the rest of `summary`. A leaf each for `extras.why`, `how` and `outside` (or `interests`) | never |
| Experience: a leafy plant for each job | `work`: position as the name, employer as the locality. A leaf for each sentence of `summary` and each highlight | there are no jobs |
| Projects: a flowering plant each | `projects`, then `extras.sideProject`. A leaf for each sentence of `description` and each highlight; the last thing said is the flower. `keywords` are the habitat | both are empty |
| Skills: single leaves in rows | `skills`: one leaf shape for each group, one leaf for each keyword | there are no skills |
| Education: a root specimen | `education`: one main root each, tagged with its years | there is none |
| Contact: a slip inside the back of the folder | `basics.email`, `url`, `profiles`. The blank sheet beside it is for `extras.next` | there is no address or link |

- **The plant is a count.** Its height follows the number of things said, and nothing is drawn that does not stand for something written. The heading over the notes says the count in words.
- **Roots are years**, one for each, up to twelve. Something without dates is a cut stem with no roots.
- **A small flower on a job** means that job's own words name a project. Its note leads to that project's sheet, and the project's label then gives the employer as its locality.
- **Seven leaves at most.** The rest are listed under "Further notes", as are keywords after the seventh in a skill group and after the sixth on a project.
- A job with no summary or highlights has one leaf, for the position. With none of the extras, the sprig has one leaf, for the newest job, or for `label` or the name when there are no jobs.
- With no contact details, `extras.next` becomes a leaf of the sprig.
- `basics.image` is not used: the label is the only portrait.

All plants are invented and drawn by code from the résumé. None is a real species and none is given a species name.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `experience`, `projects`, `skills`, `education`, `contact` | Which sheets are in the folder. The first sheet is always there, and the order is fixed. |
| `open` | `true` or `false` | Whether every leaf is open from the start. |
| `seed` | any text | Grows other plants from the same words. Change it if you do not like yours. |
| `colors.folder`, `colors.sheet`, `colors.ink`, `colors.leaf`, `colors.petal`, `colors.stamp` | a hex colour, `#rgb` or `#rrggbb` | The folder and desk, the paper, the type and pencil, the leaves and stems, the flowers, the stamp and focus ring. |

## Widths

- **Desktop** (from 1000px): the open spread. When the notes are longer than the screen, the plant stays beside them.
- **Tablet** (820px): two tall sheets side by side. The plant is grown again to suit the taller paper, and its label lies under it.
- **Phone** (390px): one sheet above the other. The hairline runs down the margin to the note, which is brought into view, and the notes run from the root upward. The tabs are one row that swipes.

The plant is grown to the measured size of its sheet, clear of the label and the stamp. A résumé written mostly in a right-to-left script mirrors the whole folder.

## Fonts

EB Garamond, Cutive Mono and Patrick Hand, with Noto Serif, Noto Naskh Arabic and the Noto Serif for Hebrew, Devanagari and Bengali. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Accessibility

- Each part of a plant is a real button, in order from the root to the tip, described by its note. The notes are a list, and screen readers get them whether or not a leaf is open.
- With reduced motion the plants are already grown and open.
- Without scripts every sheet is printed one under another, open, beside its full notes. If scripts fail to load, the same appears after about two and a half seconds.

## Choices worth knowing

- On desktop and tablet the notes run upward, so the lowest leaf has the lowest note and the hairlines cross as little as they can.
- The brief says a flower holds a project's outcome. A résumé does not mark one, so the last highlight is taken. Put the result last.
- An unfinished job's roots are counted to today by the visitor's browser.

## Not done yet

- A résumé gives no place for a job, so the label's locality is the employer. A project has one only when a job names it.
- Chinese, Japanese and Korean use the serif face on the visitor's own device. Their web fonts would add hundreds of files to every build.
- The words the folder adds itself, such as "Locality" and "Further notes", are in English whatever the résumé's language.
- Names longer than 30 letters, and scripts whose letters join, are not set round the stamp. It then carries only the sheet number.
