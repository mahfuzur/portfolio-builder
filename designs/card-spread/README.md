# Card Spread

A dark felt table printed in gold, a deck near its edge, and one card face up in the middle: the person's own. Every other card is a role they take on at work, dealt into a fan around it. Turn one over and its back lists the jobs and projects where that role was really played, in the résumé's own words. Full brief: [181-card-spread](../../briefs/181-card-spread.md).

These are not playing cards, and nothing is foretold. The titles, the figures and the layout are this design's own.

## What a visitor does

- **Deals.** Tap the deck and the next card spins out, one and a half turns, to its place in the arc. Three are dealt at the start to show how it goes. "Deal them all" does the rest.
- **Turns a card over.** A chosen card lifts to the middle, turns and doubles in size. A back with more than four entries is laid flat on its side and scrolls. "Turn over" shows the front again, and the arrows go along the fan.
- **Follows a job.** One job can stand on several cards, quoted from a different side on each. Small figures beside it lead to the others, and pointing at a card draws gold threads to the cards that share its jobs.
- **Gathers and shuffles.** No order is fixed; only The Messenger is always last in the deck.
- **Lays out every card,** face beside back, on one page with nothing hidden.

| Keyboard | |
| :--- | :--- |
| D | deals a card |
| S | gathers and shuffles |
| Tab | the name card, the fan, the deck, then the buttons |
| Arrow keys, Home, End | along the fan; with a card open, left and right go to the next one, up and down scroll it |
| Enter | turns the card over |
| Escape | puts it back |

## Where the roles come from

A role is only a name for something the résumé says was done. `roles.js` has eleven of them, each with a list of plain English words:

| Card | Some of the words |
| :--- | :--- |
| The Leader | led, headed, directed, supervised, principal |
| The Maker | built, made, created, set up, launched, developed |
| The Fixer | repaired, restored, rebuilt, renovated, debugged |
| The Teacher | taught, mentored, coached, trained, lecturer |
| The Listener | listened, interviewed, consulted, counselled |
| The Examiner | tested, surveyed, inspected, measured, researched |
| The Designer | designed, architect, drawings, sketched, illustrated |
| The Improver | cut, reduced, saved, increased, simplified |
| The Keeper | maintained, looked after, cared for, preserved |
| The Writer | wrote, edited, published, documented, translated |
| The Organiser | organised, coordinated, planned, managed, negotiated |

- The words are looked for in jobs (position, summary, highlights) and projects (description, highlights, and the side project). Not in skills, the summary about the person, or company names.
- A card exists only if a word was found. Up to three of the words found are printed on its front, all of them on its back, where the sentence is quoted with the word underlined, so anyone can judge whether the title is fair.
- "Led by", "trained as", "never repaired" and the like do not count. "Cut", "saved" and "grew" count only with how much: "by a third", "from 4 to 1", "in half", "30%". This is matching, not understanding: a sentence about somebody else's work can still match. Read your cards, and take one away if it says too much.
- With more than nine roles, the nine with the most behind them stay.
- **When no role is supported,** as with a résumé in another language or one with bare job titles, the deck is made from the sections instead: The Worker, The Maker, The Student, The Craft and The Messenger.
- **When some are,** a job no role claimed is on The Worker and a project no role claimed is on The Maker. Nothing in the résumé is left out.

**Setting your own.** Add to `roles` in `design.json`:

```json
"roles": [
  { "title": "The Host", "words": ["welcomed", "seated"], "figure": "listener", "color": "teal" },
  { "title": "The Teacher", "entries": ["Lantern Row Bakery"] }
]
```

`words` are looked for in the same way, in any script. `entries` puts a job or project on the card by its exact name. A role needs one or the other, and one that matches nothing prints no card. A role with the title of a built-in one replaces it. `figure` is any of `leader`, `maker`, `fixer`, `teacher`, `listener`, `examiner`, `designer`, `improver`, `keeper`, `writer`, `organiser`, `worker`, `student`, `messenger`, `craft`; `color` is `vermilion`, `gold` or `teal`. Both are optional.

**Removing one.** Name it in `without`: `["leader", "improver"]`. For none at all, set `deck` to `"sections"`.

## What it shows

| Part | Comes from | Not there when |
| :--- | :--- | :--- |
| The name card | front: `basics.name` and the first sentence of `basics.summary` (or of `extras.why`, or `how`, or else `basics.label`). Back: the whole `summary`, `label`, `location`, `extras.why`, `how`, `outside`, `next`, `interests` | never; it cannot be turned when its back would be empty |
| Gold lettering on the felt | `basics.label` and `basics.location` | both are empty, or they are over 62 letters |
| Role cards | `work`, `projects`, `extras.sideProject`, as above | nothing supports one |
| The Student | `education` | there is none |
| The Craft | `skills`, with a mark for each group | there are none |
| The Messenger | `basics.email`, `basics.url`, `basics.profiles` | there are none |

**The number** on a card counts what is behind it: jobs and projects, places, sets of skills, links. It is not a card number; the deck has no order.

**The marks** down both edges stand for the skill groups. A mark is filled in when an entry on that card names the group or one of its skills, and the back says which. The border has room for nine.

The arc holds nine cards. With more in the deck, dealing a tenth sends the oldest to the bottom.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `deck` | `"roles"` or `"sections"` | Whether roles are looked for, or the deck is made from the sections. |
| `roles` | a list, see above | Your own roles. They come before the built-in ones. |
| `without` | any of the eleven names of built-in roles, in small letters | Roles to leave out. |
| `openingDeal` | 0 to 9 | Cards dealt when the page opens. Never more than half the deck, so there is always something left to deal. |
| `shuffle` | `true` or `false` | Whether the deck is shuffled at the start. |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | What the deck is made from. The name card is always there; `about` holds its texts. |
| `labels` | texts by key, listed at the top of `model.js` | Replaces any words the design writes itself, card titles included, for another language. |
| `colors.felt`, `ivory`, `ink`, `vermilion`, `gold`, `teal` | a hex colour, `#rgb` or `#rrggbb` | The cloth, the cards, the ink, and the three second colours. The deck is printed in `vermilion`. |

Fonts: Cinzel and Cormorant Garamond (SIL Open Font License), loaded at build time and served from your own site. Other scripts use the reader's own serif.

## Widths

- **Desktop (1280px):** an arc of 150 degrees over the name card, deck at the lower right, the other actions at the lower left. The whole table grows with the window.
- **Tablet (820px):** a closer arc, a larger name card, the deck under it and the actions in one row at the foot.
- **Phone (390px):** the name card on top and a flat arc of 90 degrees along the bottom, held like a hand of cards. Fronts there carry only number and figure; the last card dealt is named above the fan. A chosen card fills the upper two thirds.

A name in a right-to-left script mirrors the table: dealing starts at the right end.

## How it is made

`model.js` turns the résumé into cards and `roles.js` holds the words. `figures.js` works the emblems out as plain geometry, with a slight waver to every edge and slivers carved along parallel lines, like a woodcut. `spread.js` is the arc and the deck, `useDealer.js` the hands, `Reader.jsx` the card being read, `Felt.jsx` the print on the cloth.

The list of every card is in the page itself. Without scripts it follows the name card, and it is what gets printed. With reduced motion cards are simply in place, and turning one is a cross-fade.

## Where it departs from the brief

- Card titles stand under the number, above the figure, not below it: in a fan of nine, the lower half of each card is covered by its neighbour.
- Three cards are dealt at the start, where the brief has an empty arc. Set `openingDeal` to 0 for that.
- There are sixteen figures instead of twelve, so that no two kinds of card share one.

## Not done yet

- Roles are recognised in English only. For another language, write your own with `words` or `entries`.
- On a phone, a full fan of nine runs a little past both edges, so that every card keeps a strip wide enough for a finger.
