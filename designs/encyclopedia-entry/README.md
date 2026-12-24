# Encyclopedia Entry

One volume of a printed reference work, and the person is an entry in it. So is every job, project, skill and school. The visitor looks something up in the rail, lands on an entry, and follows a small arrow to the next one. Full brief: [022-encyclopedia-entry](../../briefs/022-encyclopedia-entry.md).

## What it shows

| In the volume | Comes from | Left out when |
| :--- | :--- | :--- |
| The main entry: a defining sentence | `basics.name`, `basics.label`, `basics.location`, the current job or the last one | never |
| The work, Purpose, Method, Outside the work, Still to come | `basics.summary`, `extras.why`, `extras.how`, `extras.outside`, `extras.next` | each when empty |
| Career, Works, Early life and training | `work`, `projects`, `education` | each when empty |
| External references | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| An entry per post | `work`: who held it and when, the summary, the highlights, "Preceded by" and "Followed by" | there are no jobs |
| An entry per work | `projects` and `extras.sideProject` | there are none |
| An entry per skill, ending "Used in:" | `skills` | there are none |
| An entry per place of training | `education` with a `studyType`; without one, the school is told in the main entry only | there are none |
| Short lines such as "CAD, *see* Drawing" | the `keywords` of each skill | a skill has none |
| The infobox | the facts of the entry in view. The person's has `interests` as "Pursuits", and "Languages" from a skill group with that name | a row has no value |

`basics.image` is not used: the brief has no place for a portrait.

## Looking something up

- Type in the field, or press `/` from anywhere. Headwords come first, then entries whose text holds the words. Eight show at a time.
- Arrow keys move through the results, Enter opens one, Escape clears. With an empty field the arrow keys go through every entry.
- The words looked up are marked in yellow in the entry. Following a cross-reference clears them.
- A word that is not in the volume gets the two entries it would stand between.
- Each entry has its own address (`#entry-name`), so the back button retraces the reading.

A page is printed as in a real volume: the entry opened, then those that follow it in the alphabet, each cut to its first sentence, until the page is full. The guide words in the top corners are the first and last headwords on that page.

## How entries are connected

Every reference comes from the résumé's own words, never from a guess about the person:

- **A skill is "Used in"** a post, work or school whose text or keywords name one of its keywords. "Grading and drainage" is also found by "drainage". A name of three letters or fewer must match its capitals, so "Go" is not found in "go".
- **A work belongs to a post** when one names the other. Failing that, when its years fall inside exactly one post, the entry says just that.
- **"Referred to in"** lists the entries that point to this one and are not named above it.
- **First-person text is put in quotation marks**, because a reference work speaks of people in the third person. This is recognised in English only. Other text is printed as it is.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sortName` | `"Family, Given"` | The person's headword and place in the alphabet. When empty, the last word of the name is taken as the family name, along with small words before it ("van der"). Without a comma the whole text is the headword. |
| `alphabet` | a language code such as `"en"`, `"sv"` or `"ar"` | Whose alphabetical order the volume follows. |
| `sections` | any of `work`, `projects`, `skills`, `education`, `why`, `how`, `next`, `outside`, `sideProject`, `contact` | What the volume holds. Remove one to leave it out, with every reference to it. The order of the volume does not follow this list. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page and the type. |
| `colors.oxblood` | a hex colour | The headword, the arrows and the notch of the letter in view. |
| `colors.tan`, `colors.tint` | a hex colour | Rules; the infobox and the notches. |
| `colors.marker` | a hex colour | The words looked up. |

## Widths

- **Desktop (1280px):** a 260px rail with the field, the index and the infobox. The entry is in two columns, with thumb notches down the outer edge.
- **Tablet (820px):** the field runs along the top and opens the list in two columns. The infobox sits under the headword in two columns, the text keeps its two columns and its notches, and the index is printed at the foot of the page.
- **Phone (390px):** a 48px bar along the top, the infobox under the headword, one column. Tapping the empty field lists everything.

With more than thirty entries the index is grouped by kind. With more than twelve letters the notches share ("D–G"). A name in a right-to-left script puts the rail on the right and the notches on the left. Without scripts the whole volume is printed in order, and the references are links down the page.

## Fonts

EB Garamond and Jost, with Noto Naskh Arabic and the Noto Serif for Hebrew, Devanagari and Bengali. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Choices worth knowing

- Text is set flush left, not justified. With arrows and small capitals in columns this narrow, justified lines opened wide gaps.
- The last entries of the volume have a short page, closed by a line that counts what the volume holds.

## Not done yet

- The brief asks for true small capitals. EB Garamond has them, but the files `next/font/google` serves do not, so they are scaled capitals in a heavier weight that matches the text around them.
- Chinese, Japanese and Korean use the serif face on the visitor's own device, because their web fonts would add hundreds of files to every build.
- The volume's own words ("The post of", "Used in") are in English only.
