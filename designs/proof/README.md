# Proof

A mathematics paper about one person. It takes one sentence of theirs, states it as the Main Theorem, and proves what can be proved about it: the positions that stand behind it, one lemma each. Every statement has the word *Proof.* under it, closed. Opening it shows the evidence in numbered steps and ends with a small square drawn in blue pen. Full brief: [138-proof](../../briefs/138-proof.md).

## What a visitor does

- **Opens a proof.** The steps appear in place at once, then the pen draws the closing square in four strokes.
- **Follows a citation.** "Lemma 2" is a link: it opens that lemma where it stands, goes to it and marks it as with a highlighter. The browser's Back button returns to the citation. Each statement also says what uses it, so the argument can be read in both directions.
- **Checks the theorem.** Its square starts dotted. Each cited lemma that has been opened gets a pen tick beside its citation, and after the last one the square is inked solid. The same ticks stand at the top of the page. A pen mark waits until it is on the screen before it is drawn, so the last one is not missed.

## What it shows

| In the paper | Comes from | Left out when |
| :--- | :--- | :--- |
| Title and the lines under it | `basics.name`, `basics.label`, `basics.location` | the lines: when empty |
| Abstract, one sentence | the claim, and a count of `work` and `projects` | there is nothing to say or count |
| Axioms, accepted without proof | `education` | there is none |
| Definition 1, *the author* | `basics.name`, `basics.location`, the rest of `basics.summary` | never |
| Definitions of *the purpose* and *the method* | `extras.why`, `extras.how` | empty |
| Notation | `skills`, with the proofs that use them | there are none |
| Lemmas, newest first | `work`: position, place and dates are the statement; `summary`, `highlights` and dates are the proof | there are no jobs |
| Propositions | `projects`: `description` is the statement; `highlights`, dates, `keywords` and `url` are the proof | there are none |
| Main Theorem | the claim, and the number and dates of the lemmas | there are neither jobs nor projects |
| Remark, Example, Open Question | `extras.outside` (or `interests`), `extras.sideProject`, `extras.next` | empty |
| Correspondence | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

Sections are renumbered when one is missing. The theorem cites five lemmas by number and the others together as "the remaining lemmas", which one click opens and ticks. Without jobs it rests on the propositions instead. A proof shows six steps and keeps the others behind "further steps". `basics.image` is not used: the brief asks for no picture.

## What the paper adds, and what it does not

The steps are the résumé's own words. The paper adds only counting and citing:

- how long a position lasted, when both ends name a month, and whether it began as the one before it ended;
- whether a project's dates fall within, or overlap, those of a position. It says so only when that is true however a bare year is read;
- which highlight names which project or employer, when that name belongs to one entry only;
- which words of a proof belong to a skill. Endings are ignored, so "Planting" finds "planted", and very common words do not count.

When a résumé says no more than the statement itself, the proof says so: "Immediate from the author's résumé." The theorem does not claim that the person's sentence is proved. It counts what stands behind it, and its last step leaves the weighing to the reader.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `claim` | any text | The sentence the paper is about. Empty takes the first full sentence of `basics.summary`. Use a sentence from your own summary. |
| `sections` | any of `axioms`, `definitions`, `notation`, `lemmas`, `propositions`, `theorem`, `remarks`, `correspondence` | Which parts are printed. Their order is fixed. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the column when the résumé is mostly in a right-to-left script. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page and its text |
| `colors.pen` | a hex colour | Squares, ticks, the line under the claim, and the focus ring |
| `colors.citation` | a hex colour | Citations |
| `colors.margin` | a hex colour | Triangles and thin lines; mixed with the ink for small notes, so that they stay readable |
| `colors.highlight` | a hex colour | The statement a citation has led to |

## Widths

- **Desktop (1280px):** a column of 34em. Ticks and triangles stand in the left margin, and what uses each statement in the right one.
- **Tablet (820px):** the same column. The pen keeps its margin; "Used in" closes an opened proof instead. Controls are 44px high.
- **Phone (390px):** the column fills the width with 20px margins and 17px text, set ragged. Ticks move into the line, before each citation.

## Keyboard, scripts and paper

Proofs are native disclosure elements and citations are real links, so everything opens with the keyboard and without scripts, where only the ticks are lost. Screen readers hear "End of proof" and "Lemma 2 checked". With reduced motion the marks are already drawn. Printing opens every proof and closes them again afterwards. An address such as `#lemma-2` opens that lemma.

## Fonts

Old Standard TT, with STIX Two Text for wider Latin, Greek and Cyrillic, Noto Naskh Arabic, and Noto Serif for Armenian, Bengali, Devanagari, Georgian, Hebrew, Tamil and Thai. All are under the SIL Open Font License, loaded at build time and served from your own site. Scripts without an italic mark terms with an underline.

## Files

`paper.js` writes the paper, `words.js` handles dates, numbers and terms, `Pen.jsx` draws the marks, `index.jsx` puts them together.

## Not done yet

- The brief asks for Latin Modern Roman, which Google Fonts does not offer. Old Standard TT is the nearest open face in the same modern style. It has no true small capitals, so the browser makes them.
- The paper's own sentences are in English only. In a mirrored column they keep their own order from left to right.
- Text is 20px on a desktop and 19px on a tablet, not 17px, because Old Standard is a small face.
- Chinese, Japanese and Korean use a serif from the visitor's own computer. The open web fonts for these scripts come in a hundred or more files each.
- What has been checked is forgotten when the page is closed.
