# Cassette Mixtape

A shoebox of tapes on a knitted blanket, with a small top-loading player beside it. The tape on top is named after the person and is already in the player when the page opens: the play key goes down, the reels turn, and its inlay card lies unfolded with side A and side B. Every other tape is a job, the projects, a school or the way to get in touch. Full brief: [116-cassette-mixtape](../../briefs/116-cassette-mixtape.md).

## What it shows

| Tape | Comes from | Missing when |
| :--- | :--- | :--- |
| The top tape, titled with the name | Side A "who I am": `basics.label`, `location`, `summary`, `extras.why`, `how`, `next`. Side B "away from work": `extras.outside`, `interests` | never. With nothing but a name, side A says the current job, or the name |
| One per job | Side A: the role, the years, the summary, and the highlights when side B is taken by projects. Side B: the projects of that job | there are no jobs |
| The red tape | projects that belong to no job, then `extras.sideProject`. Twelve to a tape, then a second tape | there are none |
| Clear case, "your turn" sticker | `basics.email`, `basics.url`, `basics.profiles` | there are no links |
| Yellowed tapes | one per school | there is no education |
| Lined paper in the lid | `skills`, each with the numbers of the tapes that mention it | there are no skills and every tape fits in the box |

**Which job a project belongs to.** The job whose own text names it. Failing that, the only job whose years cover it, and side B is then headed "made in those years", which claims no more than the dates do. Everything else goes on the red tape.

**What side B holds without projects.** The job's highlights ("what came out of it"). Without those, the skills whose last word turns up in the job's text ("what I learned"). Without those too, the tape has one side and the player has no flip key.

**Long text.** A handwritten line holds sixty letters. A longer text is written up to its first full stop, comma or joining word, and carries on in print below. A side has six tracks; the rest is printed under the sixth.

## Using it

| | |
| :--- | :--- |
| Mouse, touch | Point at a tape to lift it, press to load and play it. Press a track to play from there. *Stop* pressed twice ejects. When side A runs out, press *Flip*. Press the paper in the lid to pull it out. |
| Keyboard | The heap is a list box: arrows choose, Enter loads. Space plays and stops, F turns the tape over, Escape tucks the paper back. |
| Sound | Off until the switch on the player is moved. Then the keys clunk and the tape hisses, made in the browser. There is no music. |

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `contact` | Which tapes there are, and the paper in the lid. The order is fixed. Without `about` the top tape has only the name, the label and the place. |
| `autoplay` | `true` or `false` | Whether the play key presses itself, on opening and when a tape is dropped in. |
| `sound` | `true` or `false` | Whether the player has a sound switch. |
| `pace` | a number from `0.25` to `4` | How fast the tracks run. `2` is twice as fast. |
| `colors.blanket`, `box`, `card`, `player`, `shell`, `red`, `ink` | a hex colour | The knitting, the cardboard, the inlay cards, the player, the dark shells, the red pen, tape and play key, and the biro. |

Fonts: Reenie Beanie, Gochi Hand and Atkinson Hyperlegible (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the box stands upright on the left, the card opens on the right, the player lies under it.
- **Tablet (820px):** the box lies on its side across the top, the card under it, the player at the foot.
- **Phone (390px):** the card comes first and opens downwards, its two sides one under the other. The tapes are fanned down the box below, and "the box" on the card goes there. The player is docked at the bottom with 56px keys.

Three tapes or fewer lie side by side. More than nine go in two layers, with a "dig deeper" tag; beyond eighteen they are written on the lined paper and play from there. Without scripts every card is laid flat, in order. With reduced motion nothing starts or moves by itself, and keys, reels and card change state in place. A name in a right-to-left script mirrors the page, and the card unfolds leftwards.

## Not done yet

- The brief puts side A and side B next to each other on every width. On a phone they are stacked, because two columns there leave room for three words a line.
- The opened player shows a tape already in it, so the case on top of the heap stands open and empty from the start.
- Skills are matched to tapes by whole words, and long text is cut at joining words in English only. In other languages fewer numbers appear and the cut falls between two words.
- The printed words ("who I am", "dig deeper", the keys) are in English and cannot be changed in the settings.
- Scripts other than Latin are set in the visitor's own system face, as the brief asks.
