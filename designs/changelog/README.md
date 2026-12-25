# Changelog

Release notes for a person. One straight line runs down a warm white page with a version number at each release, newest at the top. A new job raises the first number and each further year there raises the second, so the numbers alone tell how often someone has moved. Every release lists what was added, changed or fixed that year. Full brief: [084-changelog](../../briefs/084-changelog.md).

## What a visitor does

- **Filters by kind** with Added, Changed and Fixed. Entries that do not match fade out, years left empty go with them, and the line closes up. A sentence under the chips says what is left, for example "3 fixes across 2 releases. Problems solved."
- **Narrows by word.** The start of a word is enough, several words must all be there, accents do not matter, and a year or an employer works too. Matches are marked.
- **Copies a link to a release** by clicking its version number.
- **Opens the rest** of a release that has more than six entries.

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| Heading | `basics.name`, `basics.label`, `basics.location`, `basics.summary` | each when empty |
| Unreleased | `extras.next`, projects and studies with a start but no end, `extras.sideProject` | all are empty |
| "Request a feature" | `basics.email`, `basics.url`, `basics.profiles` | all are empty |
| 1.0, 2.0, 3.0 … | `work`, oldest first: the year each job began, its `summary`, "Started as …" and its `highlights` | there are no jobs |
| 1.1, 1.2 … | later years of that job in which something is dated | nothing happened that year |
| Added entries with a name | `projects`, in the year they were finished, linked to their `url` | there are none |
| Added entries marked "skill" | `skills`, see below | no release can be found for them |
| 0.1, 0.2 … | `education` and anything else before the first job | there is none |
| Without a date | finished projects and studies that have no year | all are dated |
| Skills so far | `skills` by area | there are none |
| Notes | `extras.why`, `extras.how`, `extras.outside` (or `interests`) | all are empty |

`basics.image` is not used. A résumé with four entries or fewer has no filter.

## Saying what kind an entry is, and when it was

A résumé has no field for either, so write it at the start of a highlight:

```json
"highlights": [
  "Fixed 2019: Cut the waiting list from nine weeks to four",
  "Changed: Moved the whole ward to electronic notes",
  "2020-06: Trained eleven new colleagues"
]
```

Or leave the résumé as it is and use the `tags` setting. Without either:

- **Kind.** A sentence that begins with an English verb of repair (fixed, rebuilt, cut, reduced, solved …) is Fixed, one that begins with a verb of change (moved, switched, became …) is Changed, and everything else is Added. The lists are at the top of `model.js`.
- **Date.** "in 2019" or "since 2019" inside the sentence counts, if the job was held then. Otherwise the entry stands in the release where the job began and shows the years of the job, because nobody has said which year it was.

A project's highlights stand under the project. One with a kind becomes an entry of its own.

A skill joins the oldest release that mentions it, or the one named in `learned`.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `unreleased`, `work`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts show. Their order is fixed: it is time. |
| `tags` | the beginning of a highlight → `"fixed"`, `"changed 2019"` or `"2019-06"` | Its kind, its date, or both |
| `learned` | a skill → a year, or the name of an employer, school or project | Which release the skill was added in |
| `guessKinds` | `true` or `false` | Whether first words decide the kind of untagged highlights. With `false` they are all Added. |
| `showFirst` | a whole number, 1 or more | Entries shown before the rest fold behind "Show all" |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` follows the script of the résumé. Right to left puts the line on the right. |
| `colors` | `page`, `ink`, `spine`, `added`, `changed`, `fixed`: a hex colour | The page, the text, the line and the three kinds |

The `tags` and `learned` that come with the design were written for the sample résumé and are matched by its words, so they do nothing for anyone else. Replace them with your own.

## Widths

- **Desktop (1280px):** version numbers left of the line, a 640px column right of it, dates at the column's far edge. Labels in the heading and at the foot hang from the same axis.
- **Tablet (820px):** the same axis with a narrower side, smaller numbers and 44px controls.
- **Phone (390px):** the line moves to 16px from the edge and the number stands above its entries, beside the year. Each entry has its kind and date on one line and its sentence below. The chips are one row that scrolls sideways, with the word field under it.

When a history covers twenty years or more, releases older than fifteen years share one number per job, such as 2.0–2.4.

## Without motion or scripts

All motion is fading. With reduced motion nothing fades and filtering is instant. Without scripts the full history is on the page, unfolded and without the filter.

Fonts: Instrument Sans, Martian Mono and Noto Sans (SIL Open Font License), loaded at build time and served from your own site.

## Choices worth knowing

- The kind colours are used as given for outlines. Letters and pressed chips use a darker mix, because the amber is too pale to read.
- The filter stands between Unreleased and the line, and filters only the line: what is to come has no kind yet.
- When a filter is set further down the page, the page returns to the top of the history.
- Undated projects stand at the end of the line, where they claim no year.

## Not done yet

- The page's own words ("Added", "Started as", "Year 4 at") are in English only.
- Chinese, Japanese, Korean and other scripts beyond Latin, Greek, Cyrillic, Arabic, Hebrew, Devanagari and Bengali use the fonts on the visitor's own device.
