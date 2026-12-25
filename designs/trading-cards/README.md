# Trading Cards

A sealed foil pack on a dark table. The visitor tears it open along the notch, five cards spin out and land face up, and every card turns over to tell the full story on its back. Dealt cards collect in a binder with nine pockets to a page. Full brief: [097-trading-cards](../../briefs/097-trading-cards.md).

The set, its frames, its emblems and its wrapper are original. Nothing is scored, ranked or made up: every number on a card is counted from the résumé or measured in months.

## What it shows

Cards are numbered in story order, oldest first within each kind.

| Part | Comes from | Hidden when |
| :--- | :--- | :--- |
| Wrapper | `basics.name`, `basics.label`, the first sentence of `basics.summary` (or of `extras.why` or `extras.how`), and the number of cards | never; empty lines go |
| Title card | front: name, label, size of the set, the earliest year in the résumé, `basics.location`. Back: `basics.summary`, `extras.why`, `extras.how`, `extras.outside` with `interests`, `extras.next` | never |
| Study cards, grey | `education` | there is none |
| Role cards, red | `work`: title, employer, a time bar, the year it began. Back: summary and highlights | there are no jobs |
| Work cards, blue | `projects`, and `extras.sideProject`. Back: description, highlights, keywords, link | there are none |
| Skill cards, gold | `skills`: how many, the first of them, and the cards that name them | there are none |
| Contact card, last | `basics.email`, `basics.url`, `basics.profiles` | there are none |

**Time bars.** All of them share one scale, the longest stretch in the set, with a notch for every year (every five years when that stretch is over fifteen). Point at a card and its length is marked on all the others. Dates with months are counted exactly, both ends included. Dates with only a year say "about". A card whose length cannot be told (no dates, a project with no end, one year for both ends) has no bar.

**Skills named.** A skill counts as named by a role or a work only if its words, or either half of "this and that", stand in that card's text.

**Emblems** are nested polygons grown from a hash of the card's title and the line under it. The same words always give the same emblem. Each kind also has its own cut of picture window, so colour is never the only sign.

## Using it

| | |
| :--- | :--- |
| Mouse | Drag along the top of the pack to tear it, or click it. Click a card to lift and turn it, and click again, or anywhere else, to put it down. The pack, or the button, deals the next five. |
| Touch | The same. On a phone one card is dealt at a time: swipe on for the next, swipe back for the last one. |
| Keyboard | D tears the pack and then deals. Arrow keys move between cards on the table and in the binder. Enter turns one over. While a card is up, Left and Right turn over the next one, Up and Down scroll it, and Escape puts it down. |

"Deal all" lays out the whole set. "Shuffle" mixes what is still in the pack, and puts it back in story order when pressed again. The coloured tabs on the binder bring one kind to the front.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `start` | `"sealed"` or `"dealt"` | Whether the page opens on the sealed pack or with the first cards on the table. |
| `perDeal` | 1 to 9 | Cards in one deal. A phone always deals one. |
| `highlights` | up to three texts | The cards with a foil border: a card's title, an employer, or `title` and `contact` for the first and last card. |
| `sections` | any of `education`, `experience`, `projects`, `skills`, `contact` | Which cards are in the set, and their order. The title card is always first. |
| `labels.<kind>` | two texts, one and many, as `["Job", "Jobs"]` | Renames a kind: `title`, `study`, `role`, `work`, `skill`, `contact`. |
| `colors.table`, `colors.stock`, `colors.ink`, `colors.role`, `colors.work`, `colors.skill`, `colors.study`, `colors.pack` | a hex colour | The table, the card, the print, the frame of each kind, the wrapper. |

Fonts: Gabarito for titles and numbers, Bitter for the backs, and Noto Sans, Noto Sans Arabic and Noto Sans Hebrew for other scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** five cards in a row, with the pack and a two-page binder below them.
- **Tablet (820px):** three to a row, with the pack in the last place of the last row, and one large binder page.
- **Phone (390px):** one card fills the width and comes up out of the pack below it. In a pocket a card shows only its emblem, number, title and time bar. "Deal all" lays the cards out two to a row.

Names in right-to-left scripts mirror the table, the pack and the binder, and each card mirrors with its own title.

Without scripts, or if they fail, the sealed pack is followed by every card in a list, front beside back. The printed page is that list. With reduced motion cards are simply there when dealt, and turn over with a cross-fade.

## Not done yet

- Gabarito covers only Latin script. Greek, Cyrillic and Devanagari titles use Noto Sans in bold, Arabic and Hebrew their own Noto Sans; Chinese, Japanese and Korean use the visitor's own Noto or system font, because a web font for them would be very heavy.
- The brief has a card flip in place. Here it also lifts to a readable size, because a story does not fit a card a fifth of the page wide.
- A phone's binder shows titles at about 12px, since the brief asks for three columns. A tap lifts the card to full size.
- Buttons and short labels on the cards ("Began", "Time") are in English; only the names of the kinds can be changed.
