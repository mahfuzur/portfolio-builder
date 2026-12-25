# Art Nouveau

Tall decorative panels hang one under another down a parchment page, each bordered by a plant whose stems climb as the visitor reads. Everything is a curve, flat colour inside a dark outline. Full brief: [052-art-nouveau](../../briefs/052-art-nouveau.md).

## What a visitor does

- **Arrives.** A halo of leaves grows round the name from the bottom, closes at the top in three blossoms and lets a tendril fall towards the text.
- **Scrolls.** Stems climb the sides of each panel, put out leaves at every bend, and follow the scroll position: stop, and they stop. What has grown stays grown.
- **Reads, or doesn't.** A job hangs from its stem and gets its own leaf only after it has been in view for a moment (about 0.4 seconds). The same goes for the poppy over a project. When everything in a panel has been read and its stems have reached the arch, it flowers there and at its foot. Hurry past and it keeps its buds; go back and they open.
- **Goes straight to a panel** by its bud on the thin stem in the right margin. A bud opens when its panel is reached. Panels jumped over stay in bud.

## What it shows

| Panel | Plant | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| The first | iris | `basics.name` in the halo; `label` and `location`; the first sentence of `summary` in italic, then the rest of it; `extras.why`; `extras.outside`, or `interests` | never; without any words it has no window, only the halo |
| Experience | wisteria | `work`: years, employer, role, summary, highlights, each job in an oval | there are no jobs |
| Projects | poppy | `projects`: years, name and description in arched niches; `extras.sideProject` in an oval below | there are no projects and no side project |
| Skills | honesty | `skills`, one keyword to a medallion; `extras.how` | there are no skills |
| Education | ginkgo | `education`, a line for each under one fan leaf | there is none |
| Contact | laurel | `extras.next`, then `basics.email`, `url` and `profiles` inside a wreath | there are no links |

- More than six jobs hang in two panels, titled by their years (or "Recent" and "Earlier" where years are missing).
- Nine projects are shown; "More work" adds the rest.
- `extras.how` and `extras.next` move to the first panel when theirs is left out.
- A long name is lettered on more lines, broken at spaces and hyphens, and the halo stretches to an oval when that lets it be larger.
- In right-to-left scripts the root, the curves and the margin stem mirror.

## Three widths

- **Desktop (1280px):** a 620px column with a stem on both sides, and the names of the panels beside the margin buds.
- **Tablet (820px):** the same column with larger text and more air between panels. The names of the buds appear on focus or hover.
- **Phone (390px):** a panel fills the width, with one stem on the leading edge and the margin stem over the other. Niches stand two abreast, and an odd one stands alone at the top, under the arch.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `growth` | `"scroll"` or `"still"` | Whether borders grow with the reader, or stand finished and in bloom from the start. |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which panels hang. Their order does not change. Without `about` the first panel shows the name alone. |
| `titles.experience` and so on, for every section but `about` | any text | The words in the gold bands. |
| `colors.parchment`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The ground; the text and every outline. |
| `colors.sage`, `colors.moss`, `colors.gold`, `colors.rose` | the same | Leaves; stems; bands, rings and ginkgo; flowers. The panel tints are mixed from these. |

Fonts: Federo for the lettering, Cormorant Garamond for reading, and Noto faces for Greek, Cyrillic, Arabic, Hebrew, Devanagari and Bengali (all SIL Open Font License), loaded at build time and served from your own site. Federo has only the letters of western Europe, so a title that needs any other is set whole in the text face.

## When something is missing

The page is sent complete, in full bloom, so without scripts it reads the same and nothing grows. With reduced motion, or `growth` set to `"still"`, every border is finished from the start. The ornament is hidden from screen readers.

## Not done yet

Where this departs from the brief:

- **A tall border is several shoots, not one stem.** One stem rooted at the bottom corner of a panel taller than the window would do its climbing and flowering out of sight. So each side is climbed by shoots one above another, each springing from the panel's edge as it comes into view.
- **Niches are two abreast on a phone,** where three would be too narrow to read.
- **Two or three name lines became up to five** for names of many parts.

Still open:

- A niche holds a project's name, years and description. Its highlights and keywords are not shown.
- The small headings ("Outside work", "How I work", "On the side", "More work") are in English only.
- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
