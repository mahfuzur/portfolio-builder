# Kinetic Type

One fixed poster in a single loud colour, with one black word running across it from edge to edge. The word is set in a variable typeface and the scroll plays it: scroll hard and the letters squeeze thin and tall, slow down and they spread wide and heavy, stop and they settle. The first word is the person's name; then come WORKED, MADE, KNOWS, LEARNED and WRITE, each with a short column of facts beneath. The page never slides: one word closes into black bars, the bars are recounted, and they open into the next word. Full brief: [057-kinetic-type](../../briefs/057-kinetic-type.md).

## What it shows

| Word | Under it | Comes from | Left out when |
| :--- | :--- | :--- | :--- |
| The name | one sentence, a paragraph of up to 70 words, the job title and the place | `basics.summary` (without one, `basics.label` or the newest job), then `extras.why` if the summary is a single sentence | never |
| WORKED | position, employer, years; four jobs at a time | `work` | there are no jobs |
| MADE | title, what it was, what it did | `projects` (the first highlight is the last line), then `extras.sideProject` | both are empty |
| KNOWS | skills, one to a line, grouped by area | `skills` | there are none |
| LEARNED | school, qualification, years | `education` | there is none |
| WRITE | links at double size | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

**More** raises an off-white panel with the long text: every job with its summary and highlights, every project with its years, keywords and highlights, and behind the name `extras.why`, `how`, `outside` and `next`, and `interests`. The button is there only when there is more to read. `basics.image` is not used: this design has no pictures.

## How it works

- Each word owns a screen and a half of scroll. When its facts do not fit under the headline they are shared out over pages, and each further page adds most of a screen while the word stays.
- The size of a word is solved from its letters. The width axis moves first, then the weight, and only then are the letters drawn taller than they were made, by up to 1.6 times. A word past sixteen letters goes on two lines.
- The list of words at the bottom right is a menu. The word in hand widens in it as its scroll goes by.
- The up and down arrows step from word to word, and through the pages of a word that has several. Tabbing to a link turns the poster to the word it belongs to.
- On a phone the headline turns a quarter and runs up the left edge at full height, and the facts take the rest. A phone on its side has the same layout.
- On a tablet held upright, a name in two parts goes on two lines, so it still fills the top half.
- With reduced motion the letters keep still and words change by a cut. Without scripts the words are stacked as large headings with everything under them, the long text included.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `ground` | `vermilion`, `yellow` or `cobalt` | The one colour. Type is black on the first two and off-white on cobalt. |
| `sections` | any of `work`, `projects`, `skills`, `education`, `contact` | Which words follow the name, and in what order. |
| `words` | a word for any of those five, up to 24 letters | What the headline says, for example `"projects": "BUILT"`. |

## Fonts

Anybody (width 50 to 150, weight 100 to 900) for the headline and Instrument Sans for the facts. Noto Sans, Noto Sans Arabic and Noto Sans Hebrew take over for Cyrillic, Greek, Devanagari, Arabic and Hebrew. All are under the SIL Open Font License, loaded at build time and served from your own site. A headline in those scripts moves by weight alone, Arabic and Devanagari words stay joined, and a right-to-left name mirrors the whole poster.

## Choices worth knowing

- The brief lists both MADE, WORKED and WORKED, MADE. The order here is that of its table; `sections` changes it.
- The list of words shows the first part of the name only, so a long name does not crowd it.
- In a low window fewer than four jobs may fit at a time.

## Not done yet

- Chinese, Japanese, Korean and scripts not named above use the visitor's own device face, because their web fonts would add hundreds of files to every build. There the weight moves in the steps that face has, or not at all.
- The design's own words ("More", "Why I do this", "Side project", the hint about scrolling) are in English only.
