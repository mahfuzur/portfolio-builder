# Letter Box

A hall table with the morning's post sorted on it, under a brass letter-box plate engraved with the person's name. Three plain columns, From, About and Date, and every row is the top edge of an envelope. The first one opens itself; the rest are sealed until someone slits them. Full brief: [036-letter-box](../../briefs/036-letter-box.md).

## What a visitor does

| | |
| :--- | :--- |
| Open an envelope | Click or tap its row, or press Enter on it. The paper knife runs along the top edge, the cut strip lifts off, and the letter comes out folded in three and unfolds down the page |
| Close it | The same again. It folds up and goes back |
| Read several | Any number can be open at once; the rows below move down |
| Move through the post | Tab, or the up and down arrows, Home and End |
| Come back later | Opened envelopes keep their ragged top, their lining and lighter type. The browser remembers them |
| Write | "Write back" at the top goes to the reply envelope, whose address lines are links |

## What it shows

| Row | Comes from | Left out when |
| :--- | :--- | :--- |
| The open letter | `basics.summary` (its first sentence is the opening line), `extras.why`; the postscript is `extras.outside`, or `interests` | all of them are empty. The next letter then opens itself |
| A manila envelope a job | `work`. About is the role, the postmark is the start date, the postscript is the first highlight | there are none |
| An airmail envelope a project | `projects`. About is its keywords, or its description; the letter ends with "Enclosed:" and the keywords | there are none |
| A window envelope a school | `education`. The course shows through the window | there is none |
| An airmail envelope, "Something on the side" | `extras.sideProject` | it has no name |
| "How I work", "What I would like next" | `extras.how`, `extras.next` | empty |
| A printed circular, no envelope | `skills` | there are none |
| The stamped reply envelope | `basics.email`, `basics.url`, `basics.profiles`, `basics.location` | there is no way to write |

- **From is always a place**, never an author: every letter is signed by the person. Letters from home use the person's town, or "Home" when there is none.
- **Order.** Newest first by start date. What has no date comes after, with a stamp and no postmark. The circular and the reply envelope are last.
- **Many letters.** Past twelve, cards divide them by year. With twenty or more, the oldest dated ones are tied in a bundle, "Earlier post", which opens; at least five stay out.
- **Long letters** go on over a new sheet after 180 words, broken between sentences.
- **A job or a school with nothing written about it** gets one plain sentence made from its own fields.
- **Stamps, linings and cut edges** are drawn from the sender's name, so an envelope looks the same on every visit.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `story`, `contact` | Which post has come. `story` is the side project, How I work and What I would like next. The order on the table does not follow this list. |
| `remember` | `true` or `false` | Whether the visitor's own browser keeps a note of the opened letters. |
| `tableObjects` | `true` or `false` | The keys and the resting paper knife. Without them the knife comes in from the side. |
| `colors.table`, `colors.cream`, `colors.manila`, `colors.ink`, `colors.red`, `colors.blue` | a hex colour, `#rgb` or `#rrggbb` | The six colours. Stamps, linings and the airmail border are made from them. |

## Widths

- **Desktop (1280px):** the table is 860px wide, with the keys on its left and the knife on its right.
- **Tablet (820px, upright):** the plate moves to the left and the knife lies beside it; rows are 60px high and the letters a size larger.
- **Phone (390px):** each row has two lines, sender and postmark above and subject below. An opened letter runs from edge to edge at 17px, and the knife comes in from the side.

Right-to-left names mirror the columns, the table and the direction of the knife.

## Without motion, or without scripts

With reduced motion there is no knife and no unfolding: letters are simply there. Without scripts, and in print, every letter is open in order. If the scripts never arrive, the letters show after about two and a half seconds.

## Fonts

EB Garamond, Shadows Into Light Two and Fjalla One, with Noto Serif italic, Noto Naskh Arabic and Noto Serif Hebrew for the letters those three lack. All are open-licensed, loaded at build time and served from your own site.

## Not done yet

- The brief gives the last row a button like the others. The reply envelope has nothing lying over it, so it is always in full view and its links need no opening.
- Chinese, Japanese, Korean and other scripts use a serif face on the visitor's device.
- The words the letters add themselves (Dear reader, Yours, P.S., Enclosed, the plain sentences) are in English whatever the résumé's language.
