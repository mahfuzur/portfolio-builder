# Screening Room

A dark catalogue of one person's work. Shelves of drawn title cards run off the edge of the screen, one card is always ringed in amber, and the arrow keys move the ring. Jobs are seasons that open into numbered episodes, and the screen at the top changes to match. Full brief: [077-screening-room](../../briefs/077-screening-room.md).

## What it shows

| Part | Comes from | Left out when |
| :--- | :--- | :--- |
| The screen | `basics.name`, `basics.label`, `basics.location` and the first sentence of `basics.summary` (or of `extras.why` or `extras.how`; with none of these and no label, the newest job) | never |
| Start here | `basics.summary`, `extras.why`, `extras.how`, `extras.outside` with `interests`, `extras.next`: one card each | all are empty |
| Seasons | one card per job; the first job is season 1. Opens to `summary` and to `highlights` as episodes | there are no jobs |
| Specials | one card per project, then `extras.sideProject`. Opens to `description`, `keywords`, `url`, and `highlights` as the outcome | there are neither |
| Genres | one tag per skill group. Opens to its keywords and the jobs and projects that mention one of them | there are no skills |
| Pilot | one card per qualification | there is no education |
| Credits | the email, website and profiles, each card a link | there is nothing to link to |

A shelf with one title gives it a card twice as wide. Three or more end in a count. A season shows eight episodes and folds the rest under "More from this season". A job without highlights opens to its facts and summary only. A card with nothing but a title changes the screen and drops no panel.

**Posters** are drawn from the title: a hash picks one of twelve colour pairs, one of four shapes (arc, bar, ring, steps) and how the shape is turned, with a nudge so that neighbours never match. The pairs are made so that the title reads on both colours. Each episode is the season's own picture with the shape moved on by one turn.

**Genres** match loosely, because people write skills and project keywords differently: a title is listed when its text contains the skill as a phrase, or when one of its keywords is part of the skill ("Drainage" and "Grading and drainage"). Capitals and a plural s are ignored. When nothing matches, only the skill's keywords show.

## Moving around

| Key | Does |
| :--- | :--- |
| Left, Right | One card along the shelf. In an open season, one episode along. With any other card open, the next card opens in its place |
| Up, Down | One shelf. Up also closes an open card |
| Enter | Opens the card, or follows a link in Credits |
| Escape | Closes it |
| Tab | Shelf by shelf, then through what is inside an open panel |

A pointer clicks any card; the arrows at the right of a shelf move along it. A finger swipes a shelf and taps a card. In a résumé written mostly in a right-to-left script the shelves start at the right and the arrow keys reverse.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `start`, `seasons`, `specials`, `genres`, `pilot`, `credits` | Which shelves exist, and their order. |
| `banner.color` | `coral`, `pine`, `lilac`, `berry`, `moss`, `indigo`, `blush`, `rust`, `sky`, `violet`, `bone`, `forest`, or `auto` | The colour pair behind the name. `auto` picks one from the name. |
| `banner.shape` | `arc`, `bar`, `ring`, `steps`, or `auto` | The shape behind the name. |
| `opening` | `true` or `false` | Whether the screen cuts through three posters before the name. |
| `colors.focus` | a hex colour | The ring. |
| `colors.tag` | a hex colour | Season tags, keywords and genre cards. Pick one that dark text reads on. |

Fonts: Outfit and Hanken Grotesk, with Noto Sans Arabic and Noto Sans Hebrew for those scripts (all SIL Open Font License), loaded at build time and served from your own site. Other scripts use the visitor's own fonts.

## Widths

- **Desktop (1280px):** two and three quarter cards to a shelf. An open panel sets the synopsis beside the episodes. The screen stays pinned in a low form while shelves pass under it, so episodes always change in view.
- **Tablet (820px):** smaller cards, the screen pinned as well. In an open panel the synopsis runs across the top and the episodes get the full width below.
- **Phone (390px):** one and a half cards to a shelf, moved by swiping. The screen scrolls away while browsing and stays pinned only while a card is open.

With reduced motion the opening is skipped and shelves move without the 90 millisecond shift. With scripts off every shelf prints as a heading with its entries in full; if scripts fail to arrive the same text appears after six seconds.

## Not done yet

- The brief describes the screen above the first shelf. It is also pinned while scrolling, which the brief does not ask for: without it nobody could see it change with the episodes of a lower shelf.
- The words of the interface (Seasons, Episodes, Close and so on) are in English whatever language the résumé is in.
