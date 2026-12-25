# Sheet Music

A score for a career, on one long strip of cream manuscript paper. Press play and a cursor travels along the staves; a pen writes one bar ahead of it, and under the notes, where a song has its lyric, run the words of the résumé. Every period is a movement with its own tempo. Full brief: [118-sheet-music](../../briefs/118-sheet-music.md).

## What it shows

| Résumé part | Appears as | Left out when |
| :--- | :--- | :--- |
| `basics.name` | the title above the first system | always there |
| first sentence of `basics.summary`, or `basics.label` | the dedication under the title | both are empty |
| `basics.summary`, `extras.why` | the introduction, four bars; its words are the summary, or the label, or the name | the four bars are always there |
| `skills` | the list of instruments before the first bar | there are none |
| `education` | the prelude | there is none |
| `work` | numbered movements, oldest first | there is none |
| `projects` | phrases on the lower stave under the job they began in, with boxed letters | there are none, or there are no jobs |
| `extras.how`, `extras.outside` (or `interests`), `extras.next`, `extras.sideProject` | the coda | all are empty |
| `basics.location`, `email`, `url`, `profiles` | the composer's note after the final double bar, dated with the first and last year of the résumé | all are empty |

The panel under the strip holds every text whole, one page for each movement, and turns to the page being played. `basics.image` is not used.

- **No projects:** there is one stave. The studies and a side project are then sung on it.
- **Projects but no jobs:** the projects are a movement of their own, on one stave.
- **Undated projects** are spread along the jobs in the order they are listed.
- **A break between two jobs** is a bar of rest under a pause sign. It takes both dates: more than two empty months when they name months, more than a year between them when they name years only.

## How the notes are made

`music.js` makes the tune from the text, with nothing random and nothing quoted:

1. A text is cut into words. Scripts written without spaces are cut into pairs of signs.
2. The number of letters in a word picks one of thirteen short figures, each filling one or two beats. "The" is two quavers; "landscape" is four.
3. The letters are shared out among the notes of the figure. The code points of each share, added up, choose one of five notes: a pentatonic scale, so any two notes sound well together. The same word always gives the same notes, in any script.
4. Up to three words go into a bar of four beats, and rests fill what is left. A note that would run over the middle of a bar is written as two, tied.
5. A movement closes with its home chord. If the text is shorter than the movement, its tune goes on without words: upside down, backwards, at half speed. A long stretch ends with the words again.

The key is one of five, chosen by the letters of the name. The tempo mark goes by how long a job lasted: Presto under a year, Vivace under two, then Allegro, Allegretto, Moderato, and Andante from eight years. A job without dates has "Tempo giusto". A job that goes on is counted to the latest date in the résumé and is never faster than Allegro.

The introduction has four bars. A single job has sixteen. With more jobs a movement has twelve at most, and when the strip would pass 160 bars, the earliest shrink to four with their title only. A movement with more than ten projects gets a bar for each.

`score.js` also has `faults()`, which checks that every bar on every stave adds up to four beats.

## Using it

- The transport: previous movement, play or pause, next movement, sound.
- Space plays and pauses, Left and Right move by a bar, Page Up and Page Down by a movement, Home and End to the ends, M turns the sound on or off.
- Click a bar to go there. Wheel or swipe to look along the strip; while it is playing, the strip returns to the cursor after four seconds.
- The sound is made in the browser. It is off until the visitor turns it on, and nothing is created for it before that.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `loud` | a list of names of jobs, projects, schools or the side project | These are written loud: an *f*, and an accent on every word. The one that comes with the design belongs to the sample résumé, so replace it. |
| `key` | `"G"`, `"D"`, `"A"`, `"F"` or `"Bb"` | The key of the score. Empty: the name decides. |
| `pace` | 0.5 to 2 | Makes every tempo slower or faster. |
| `sections` | any of `about`, `education`, `work`, `projects`, `skills`, `coda`, `contact` | Which parts are in the score. |
| `colors.paper`, `ink`, `stave`, `red`, `pencil`, `cursor` | a hex colour, `#rgb` or `#rrggbb` | The paper; notes and text; stave lines; rehearsal letters and the word being sung; bar numbers and what is not yet written; the cursor. |

## Widths

- **Desktop (1280px):** six to eight bars across, depending on the words and the height of the window; the notes in columns below: the job, then its projects.
- **Tablet (820px):** about four bars at the same size, and a taller panel in which the texts follow one another.
- **Phone (390px):** three to four bars across, the lower stave in cue-size notes, the transport keys 48px, and the transport and notes in the lower 40 percent.

## Scripts and fallbacks

The staves are hidden from screen readers. They get the title and the programme notes as headed movements, and a "Read each phrase" button (it shows when it has the keyboard focus) that announces each phrase as it starts. With reduced motion the score is written from the start and the cursor steps bar by bar. With scripts off, the first eight bars are a still above all the notes. Music reads left to right in every script; titles, words and notes follow their own direction.

## Fonts

Cinzel (title and headings) and EB Garamond (words and tempo marks), with Noto Serif, Noto Naskh Arabic, Noto Serif Hebrew, Noto Serif Devanagari and Noto Serif Bengali for those scripts. All under the SIL Open Font License, loaded at build time and served from your own site. Other scripts use the visitor's own fonts. The music symbols are not a font: they are drawn in `glyphs.js`, so that the pen can write them.

## Not done yet

- The brief asks for Bravura for the music symbols. `next/font/google` does not offer it, and a font cannot be written stroke by stroke, so the symbols are drawn for this design.
- A résumé has no field for what matters most to a person, so the loud entries are set in `design.json`.
- On a phone a bar of three long words is wider than a quarter of the screen, so sometimes three bars fit rather than four.
- The page's own words ("Prelude", "Composer's note", "From bar 5") are in English only.
