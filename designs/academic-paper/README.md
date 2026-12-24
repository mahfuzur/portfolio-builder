# Academic Paper

A journal article with one person as its subject: a title phrased as papers phrase them, a sole author with an asterisk, an abstract, numbered sections, two figures, a table, notes and references. Nothing on it moves. Rest the pointer on a note number, a citation or a mention of a figure and it opens in the margin, level with its line and joined to it by one hairline. Full brief: [021-academic-paper](../../briefs/021-academic-paper.md).

## What it shows

| In the paper | Comes from | Left out when |
| :--- | :--- | :--- |
| Title | up to three of the most used project `keywords` (or skills), `basics.label` (or the newest position) and the years worked | never |
| Author line, affiliation | `basics.name`; the current employer and `basics.location` | the affiliation, when both are empty |
| Received, revised, accepted | the first dated entry, each later position, the newest position; note 1 says so | nothing is dated |
| Abstract | `basics.summary` up to 150 words, then a sentence that counts what the paper reports | never: without a summary the paper says who it concerns |
| Author note | `education` | there is none |
| Introduction | what did not fit in the abstract, `extras.why`, the person's own pages, and a plan of the paper | there is nothing to introduce |
| Background, with Fig. 1 | `work`, a subsection for each position | there are no jobs |
| Methods and results | `extras.how`, then `projects`: aim (`description`), approach (`keywords`, dates), findings (`highlights`) | there are no projects |
| Table 1, Fig. 2 | `skills`, and the entries that name them | there are no skills; the figure also when fewer than two links are found |
| Discussion | `extras.sideProject`, `extras.outside` (or `interests`), `extras.next` | all are empty |
| References | every link in the résumé that the text cites, numbered in the order they are first cited | there are no links |
| Notes | how long a position was held, which projects its dates overlap, and `interests` when `extras.outside` is also given | there is nothing to note |
| Correspondence, and the author's asterisk | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

Sections are renumbered when one is missing. `basics.image` is not used: the brief asks for no portrait.

Where a text names a project, employer or school that has a link, the citation is added after the name.

## What is worked out, and how

- **Where a skill was used.** The table and Fig. 2 only list an entry whose own text contains a word of the skill (`names` in `words.js`). Endings are ignored, so "Planting" finds "planted", and very common words such as "design" or "team" do not count.
- **Dates that overlap.** A note says so only when it is true however a bare year is read.
- **Fig. 1** draws a date given only as a year at the middle of that year, and says so. An open arrow marks work with no end date. It needs two dated entries.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `title` | any text | Replaces the title the design writes. Empty keeps it. |
| `sections` | any of `introduction`, `background`, `methods`, `skills`, `education`, `discussion`, `figures`, `references` | Which parts are printed. Remove one to leave it out. The order of a paper is fixed, so the order of this list does not matter. Without `references` there are no citations. |
| `colors.page`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page and the text. |
| `colors.link` | a hex colour | Links, marks, the hairline, and projects in the figures. |
| `colors.rule`, `colors.tint`, `colors.caption` | a hex colour | Light rules; the ground of the abstract and open notes; captions and small labels. |

## Widths

- **Desktop (1280px):** a contents rail, the article at 680px, and a margin for notes. With more than eight subsections the rail shows only those of the section in view.
- **Tablet (820px):** the rail becomes a Contents bar that stays at the top and says where you are. The margin stays, and a tapped note opens in it. The running head, figures and table use the full width.
- **Phone (390px):** one column. A tapped note opens under its paragraph, table rows become short entries, and both figures are redrawn for the narrow column.

## Keyboard, scripts and paper

Tab to a mark and its note opens; Tab again reaches the links in it; Escape closes it. Each mark is a real link to its endnote, reference or figure, and each of those links back, so everything works without scripts. The print stylesheet leaves out the rail and prints notes and references at the end.

## Fonts

STIX Two Text and Source Sans 3. For scripts STIX lacks: Noto Serif, Noto Naskh Arabic, and Noto Serif for Armenian, Bengali, Devanagari, Georgian, Hebrew, Tamil and Thai. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- The author's asterisk is already open when the page arrives on a desktop or tablet, so the contact details are on the first page and the hairline shows how notes behave.
- On a narrow window the first tap on a mark opens its note instead of following the link.

## Not done yet

- References are the links a résumé holds. The résumé format has no field for publications, talks, certificates or people willing to vouch.
- The paper's own sentences are in English only. With a right-to-left name the rail and margin swap sides, but those sentences still read left to right.
- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- On a phone, a keyboard user reaches the links of an open note after the other marks in that paragraph.
