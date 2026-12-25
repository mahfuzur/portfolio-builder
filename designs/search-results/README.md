# Search Results

The page that comes back after searching for one person, except that every result is about them. The name is already in the field and the page is already complete. Type another word and the results are cut and ranked again on every keystroke, each with the two lines that mention it. Full brief: [075-search-results](../../briefs/075-search-results.md).

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The knowledge box: name, role, one sentence, facts, opening paragraph | `basics.name`, `basics.label`, the first sentence of `basics.summary`, then the rest of it. Without a role and a summary, the current or last job stands in for the sentence | only the name is certain |
| Facts: Works at (or Last job), Based in, Studied, First job, On the side, Interests | `work`, `basics.location`, `education`, `extras.sideProject`, `interests` | each when empty |
| Outlined buttons, and the top result for "contact" | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| Work results | `work` | there are no jobs |
| Projects results, with up to three links under them | `projects`, `extras.sideProject` | there are none |
| Education results | `education` | there is none |
| Skills results, "Try" and "Other searches" | `skills`, then employers, then project `keywords` | there are none |
| Questions with an answer | `extras.why`, `extras.how`, `extras.outside` with `interests`, `extras.next` | each when empty |

`basics.image` is not used: the box has no place for a picture.

## Searching

- Everything happens in the page. No request is made and nothing typed is sent anywhere.
- With the person's name, or nothing, in the field, everything is listed, newest first. Entries without a date are dealt in between the dated ones, and skills come last.
- The name may stay in front: "Linnea Okafor drainage" is the same search as "drainage".
- Capitals and accents are ignored. A word matches the start of a word, so "school" finds "schoolyard" and "drain" does not hide inside another word. In scripts that are written without spaces, and in Arabic and Hebrew, it matches anywhere.
- With several words, entries that have all of them come first. Entries that have at least half follow, and say which word they lack.
- A match in a title counts most, then keywords, the place and the text. Whole words count more than beginnings. Equal scores keep the newest first.
- The count above the list is the number of entries in it. "2 mentions" is counted in the entry. The numbers in the tabs follow the search.
- A title opens its entry in place, with the words on yellow, and stays violet afterwards.
- `/` goes to the field, Enter to the first result, Escape back to the name.
- The search is in the address (`#q=drainage`), so a result page can be sent to somebody, and Back returns to the search before.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `searchName` | any text | The made-up name of the search page, at the top on a wide screen and at the foot. Empty leaves it out. |
| `sections` | any of `work`, `projects`, `skills`, `education`, `questions`, `contact` | What is searched and shown. Remove one to leave it out. Tabs and results keep their own order. |
| `suggestions` | a list of texts | Searches to offer first, before those made from the skills and employers. One that finds nothing is not shown. |
| `colors.ink`, `colors.muted` | a hex colour, `#rgb` or `#rrggbb` | Text and outlines; breadcrumbs, labels and counts. |
| `colors.title`, `colors.visited` | a hex colour | Titles, links and the initials; titles that were opened. |
| `colors.match` | a hex colour | Behind the words found in an opened result. |

Values that are not valid are ignored.

## Widths

- **Desktop (1280px):** a 652px column near the leading edge. The initials and the rank of each result hang in the margin beside it. The field stays at the top while the page scrolls.
- **Tablet (820px):** the field and the column run to the far edge, the tabs share the full row, the facts stand in two columns, and everything that can be tapped is at least 44px high.
- **Phone (390px):** the initials move into the field, which spans the width. The suggestions and the tabs scroll sideways in their own rows. The box shows the sentence and three facts, with the rest under "more".

A name in a right-to-left script puts the column, the initials and the ranks on the right and turns the breadcrumb arrows. Without scripts the field and the tabs are hidden and every entry is listed in full.

## Fonts

Arimo (Apache License 2.0) and Lora (SIL Open Font License), loaded at build time and served from your own site. Arabic, Chinese, Japanese and Korean use the visitor's own system fonts.

## Choices worth knowing

- The suggestions are a row under the field and not a list that drops over the page, because the results that change with each keystroke would be hidden behind it.
- As soon as something else is asked, the knowledge box shrinks to the name and role, so the answers are in view. The name brings it back.
- The tabs narrow the search that is in the field; they do not write a query into it. This is how the brief's "preset queries" were read.
- Questions sit after the third result on arrival. When something is asked, those that match take their place in the ranking.

## Not done yet

- The page's own words ("Works at", "Before this", the four questions) are in English only, and so are the small words left out of a query and the plural "s".
- The brief ends a project's snippet in its result. The result follows the description, so on a phone it can fall outside the two lines.
