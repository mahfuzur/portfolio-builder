# Title Sequence

Opening credits for a life. A widescreen frame between black bars holds a run of flat title cards made from seven pieces of cut paper: the same seven, from the first card to the last. Scrolling moves the papers. A bar with the name standing on it is pushed up into a doorway, the doorway comes apart into columns, the columns become a staircase, and each arrangement carries the next credit: starring as, also made, based on, with thanks to. At the end all seven gather into one disc, which comes to rest as the full stop after the last name. Full brief: [111-title-sequence](../../briefs/111-title-sequence.md).

## What a visitor does

- **Scrolls**, or swipes. One screen of scrolling is one card. The change follows the hand, so it can be stopped halfway, held, and run backwards. Nothing plays by itself.
- **Presses a tick** in the lower bar to go to a card. The papers go straight there without passing through the cards between.
- **Uses the keyboard.** Arrows, Page Up, Page Down and Space go one card on or back (one screenful at a time in the full credits), Home and End to the ends. Tabbing to a link brings its card.

## What it shows

| Card | Comes from | Left out when |
| :--- | :--- | :--- |
| Opening titles | `basics.name`; the first sentence of `basics.summary`; `basics.label` and `basics.location`. Without a summary the label takes the sentence's place, then the newest job | never |
| The story so far | the rest of `basics.summary` | there is no more than a sentence |
| Starring as | `work`, a card for each of the first six: position, employer, years, summary | there are no jobs |
| Also made | `projects`, then `extras.sideProject`, six cards at most: name, years, link, description | both are empty |
| The crew | `skills`: a poster for each group, six at most, with its keywords as names | there are none |
| Based on | `education`: the newest large, the others in lines beneath | there is none |
| Inspired by | `extras.why` | it is empty |
| With thanks to | `interests` as names, `extras.outside` beneath | both are empty |
| The full credits | everything that found no room on a card: further jobs, projects, skills, schools and links, further highlights, keywords, and `extras.how` | nothing is left over |
| To be continued | `extras.next` | it is empty |
| Directed by | the name again, and `basics.email`, `basics.url`, `basics.profiles` as the distributors | never; the links go when there are none |

A card carries forty words. A longer text opens with as many whole sentences as fit and stands in full in the roll. `basics.image` is not used: the design has no photographs.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `story`, `starring`, `made`, `crew`, `based`, `inspired`, `thanks`, `roll`, `next`, `contact` | Which cards are in the sequence, and in what order. The opening is always first and the end card always last; without `contact` the end card has no links. Without `roll`, what does not fit on a card is not shown. |
| `roles`, `productions` | a whole number from 1 to 6 | The most jobs, and the most projects, with a card of their own. |
| `labels` | an object with any of `opening`, `story`, `starring`, `made`, `crew`, `based`, `inspired`, `thanks`, `roll`, `next`, `end`, `links` | The small line over a credit, up to 40 characters, for example `"starring": "in the role of"`. |
| `colors` | an object with any of `orange`, `black`, `bone`, `mustard`, `blue`, each a six-digit hex colour | The papers. Orange is also the card they lie on. Lettering turns black or bone to suit the paper under it. |

Fonts: Londrina Solid and Jost (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the 2.39 to 1 frame across the full width, the credit on one side and the papers on the other.
- **Tablet (820px, upright):** 2.39 to 1 would leave a thin strip, so the frame is square. The credit stands above the papers, and the name has a bar for each half.
- **Phone (390px):** a four by five upright card. The posters of the crew lie in rows, and the full credits run in one column.

On upright frames all the ticks of one part are a single touch target that leads to its first card. A phone on its side gets the wide frame with smaller type.

## Other scripts, reduced motion, no scripts

- A name in a right-to-left script turns the whole sequence round: bars enter from the right and text aligns right. Scripts without capitals are set heavy instead of tall, in Jost for Cyrillic and in the visitor's own typeface for the rest.
- With reduced motion the cards appear complete and scrolling steps from one to the next.
- Without scripts the cards stack as still frames, the full credits at their whole length.

## Files

`papers.js` holds the seven papers and every arrangement, `fit.js` works out type sizes from tables of letter widths, `model.js` turns the résumé into cards, `sequence.js` turns the scroll position into a change, `index.jsx` is the page.

## Choices worth knowing

- The brief says nothing plays by itself. The one exception is the arrival: the letters of the name stand up along the bar once, within a second or so.
- The three small papers lie under the black one on the first and last card and over it in between. The pile is turned over at the moment they lie clear of each other, where it cannot be seen.
- The brief's table has no card for `extras` or `interests`. "Inspired by", "With thanks to" and "To be continued" were added for them.
- On a phone the brief asks for both a four by five card and bars of 24px. A phone is taller than that, so the card keeps its shape and the bars take the rest.

## Not done yet

- The labels ("starring as", "directed by") can be changed in the settings, but the headings inside the full credits, the word "now" and the scroll hint are in English only.
