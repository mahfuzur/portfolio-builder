# Minimal Vintage

The printed finding aid of a small archive, and the archive is one person's working life. Every job, project and school is a catalogue entry with an accession number and a drawn plate. Rest the pointer on one and it comes forward in charcoal, its slip appears in the margin, and every entry the slip cites brightens too. Full brief: [054-minimal-vintage](../../briefs/054-minimal-vintage.md).

## What it shows

| In the catalogue | Comes from | Left out when |
| :--- | :--- | :--- |
| The collection title | `basics.name` | never |
| One italic sentence | the first sentence of `basics.summary`, or `basics.label` | both are empty |
| Scope and content | the rest of `basics.summary`, then `extras.why` | both are empty |
| The buff card at the head: occupation, place, dates, and the series with their counts | `basics.label`, `basics.location`, the earliest and latest years, the lists below | each line when it is empty |
| Series: Experience | `work`: employer as the title, position under it, `summary` in two lines | there are no jobs |
| Series: Projects | `projects`: `description` in two lines and the first highlight as a result line; `extras.sideProject` comes last, marked "A side project" | there are none |
| Series: Skills | `skills`: an index of terms, each with the numbers of the entries that name it | there are no skills |
| Series: Education | `education`, each marked with a round olive date stamp | there is none |
| Method, Outside work, Accruals expected | `extras.how`, `extras.outside` (or `interests`), `extras.next` | each when empty |
| Enquiries | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

A series with nothing in it is left out and the later numerals move up. `basics.image` is not used, because the plates are drawn.

## Reading it

- **Hover** an entry or an index term. Its slip gives the typed fields, the whole description, every highlight, and what else to see. Moving towards the slip does not lose it.
- **Click** the entry, or "Hold this slip", and the slip stays beside you while you scroll to what it cites. Click again, click the paper or press Escape to let go.
- **Follow a number** on a slip and the page fades out, then up again with that entry held.
- **Tab** brings each entry forward in the same way.
- **On a touch screen** the entry nearest the middle counts as hovered. A strip along the foot gives its number and its references. Tap the entry, or "Read slip", for the whole slip.
- Every entry has its own address, such as `#no-2019-01`.

## How it is catalogued

- **Accession numbers** are the year something began and its order within that year, across all series, so no two are alike. Undated things are `n.d.01`, `n.d.02` and so on.
- **"See also"** joins two entries when one names the other. A project that no job names is joined to the job whose years hold it, if there is exactly one.
- **A term is cited** by the entries that use its words. "Grading and drainage" is also found by "drainage". Names of three letters or fewer, and names with signs such as `C#`, must match exactly. A term nothing cites is printed plainly, without a number.
- **Plates** are drawn from the title by code: ten kinds of printer's diagram made of circles, rules and hatching. No kind comes back until nine others have been used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts are shown. The order of the page does not follow this list. |
| `latest` | a whole number, 1 or more | How many entries a series shows before "View full series". |
| `seeAlso` | pairs of names, such as `[["CAD", "Fernbank Studio"]]` | Adds a reference the résumé's words do not make by themselves. Use the exact name of an employer, project, school, course or term. |
| `grain` | `true` or `false` | The tooth of the paper. |
| `colors.cream`, `colors.charcoal`, `colors.brown`, `colors.olive`, `colors.buff` | a hex colour, `#rgb` or `#rrggbb` | The page, the entry in focus, entries at rest and plates, stamps and marks, slips. Keep brown at 4.5 to 1 or more against cream. |

## Widths

- **Desktop (1280px):** a 560px column, plates in the right margin, and the slip in a third column beside them.
- **Tablet (820px):** the same column and plates. The card at the head spreads out in two halves, and slips lie along the foot of the screen.
- **Phone (390px):** each entry opens with its plate beside its number and dates, and the text runs the full width below.

A résumé written mostly in a right-to-left script turns the page round, with plates and slips on the left.

## Fonts

Libre Caslon Text, Karla and Cutive Mono, with Noto Serif (Cyrillic, Greek), Noto Naskh Arabic, and the Noto Serif for Hebrew, Devanagari and Bengali. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- Text at rest is never fainter than the brown of the brief (5.2 to 1), so when one entry comes forward the others recede by their plates, not their words. Ink changes colour at the same speed as things fade.
- Olive and brown are too pale for small type on the buff card. Words there use them mixed with charcoal; rules, dots and stamps keep them pure.
- With reduced motion nothing fades, everything is at full ink, and the entry in focus gets a rule in the margin.
- Without scripts every slip is printed under its entry.

## Not done yet

- The brief lists a place on each slip. A résumé gives no place for a job or a project, so the slip gives the position or the subjects instead, and the link as "Held at".
- The catalogue's own words ("Series", "See also", "Accruals expected") are in English only.
- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- Scripts whose letters join are not set round the edge of the date stamp, and neither are school names longer than 34 letters. Those stamps carry a ring of dots and the years.
