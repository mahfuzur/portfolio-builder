# Loom Tapestry

A wall hanging on an upright loom, woven while it is read. A few hundred warp threads hang from a wooden beam. At first there is only a heading band with the person's name in dark wool. Scroll, and a shuttle throws coloured yarn from side to side, a comb beats each row up, and the career grows downward as one length of cloth. Full brief: [170-loom-tapestry](../../briefs/170-loom-tapestry.md).

## What a visitor does

- **Scrolls, and so weaves.** The edge of the finished cloth stays about two thirds of the way down the screen. Plain weave is thrown in broad passes, pattern bands row by row, and the bare warp shakes at each beat of the comb. A fast scroll or a jump is caught up with quickly.
- **Scrolls back.** Nothing unravels. The shuttle waits where it was left.
- **Watches the first pattern band.** Shortly after the page opens the loom weaves that one by itself: the first time a second colour enters the cloth.
- **Follows the ribbon** at the left edge to any section. On a phone it is a short piece of ribbon at the foot of the screen that unfolds.
- **Reaches the end.** The last row is beaten in, the warp is cut and falls away, and the person's links hang from the cloth as tassels.

On a wide screen, hanks of the first five yarns of the cloth hang on the wall, and the one that is in the shuttle is lit.

## What it shows

| In the cloth | Comes from | Not woven when |
| :--- | :--- | :--- |
| Heading band | `basics.name`, `label`, `location`, the first sentence of `summary` | only the name is always there |
| First plain band | the rest of `summary` | there is no more of it |
| Experience: one band per job between two pattern bands | `work` | there are no jobs |
| Projects: bands framed on all four sides | `projects` | there are none |
| Skills: one stripe of colour per group | `skills` | there are none |
| Education: bands between zigzags | `education` | there is none |
| Notes | `extras`, or `interests` when `extras.outside` is empty | all are empty |
| Tassels | `basics.email`, `url`, `profiles` | there are none; the cloth then ends in a plain fringe |

Beyond fifteen in a section, the earliest are single stripes that open when chosen.

## What height, colour and pattern mean

**None of them rates a period of the person's life.** A tall band has more to say, and that is all.

- **Height** follows the length of the text. It is not a measure of time or importance.
- **Colour** says which section a band belongs to: madder for experience, indigo for projects, weld for education, undyed grey-brown for notes, walnut for skills and contact. Skill groups take the dyes in turn.
- **Pattern** is worked out from the words. A job's pattern reads the letters of its title one by one as steps up or down, and lays that line of steps across the cloth and down it at once. The employer's name chooses the second colour and where the pattern starts, so two posts with one title differ. A project's name sets the size and colours of its rings. A course and its school set the slope and colours of its zigzag. The person's own name makes the first band and the last. The same résumé always weaves the same cloth.

The patterns are invented by these rules. They are not taken from, and do not stand for, any traditional or cultural pattern.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts are woven. Their order in the cloth is fixed. `about` is the band after the heading; the heading itself is always there. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` aligns text to the right and starts the shuttle from the right when the résumé is mostly in a right-to-left script. |
| `colors` | hex colours for `wool`, `warp`, `madder`, `indigo`, `weld`, `walnut`, `wall` | The yarns, and the wall behind the loom. Words on a dyed ground take wool or walnut, whichever is easier to read there. |
| `words` | for example `{ "experience": "Arbeid" }` | The page's own words: `about`, `experience`, `projects`, `skills`, `education`, `notes`, `contact`, `why`, `how`, `outside`, `next`, `side`, `email`, `website`, `now`, `bands` (read out by screen readers). |

Fonts: Marcellus and Vollkorn, with Noto Serif and its Arabic, Hebrew, Devanagari and Bengali companions for other scripts (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** a 720px cloth of 240 warp threads between two uprights, the ribbon hanging on the left, the yarns on the right. In a job, employer and years stand beside the text.
- **Tablet (820px):** the same cloth nearly fills the width, and the ribbon becomes a narrow band with its names set upright.
- **Phone (390px):** the cloth fills the width, the uprights go, and there are 94 thicker threads. Employer and years sit above the text, projects keep half a ring at each side, and the tassels hang on cords of growing length, each beside its link. The same is done at any width when there are more than four links.

## Without motion or scripts

With reduced motion the whole cloth is already woven and the shuttle lies on the lower beam. The same finished cloth is what the page holds before any script runs, so it is also what shows with scripts off, on paper, and to a screen reader. Moving to a link with the keyboard weaves as far as that link at once.

## How it is drawn

All cloth is a handful of small repeating pictures, made in `weave.js`. Weaving only slides a cover of bare warp off the finished page. `loom.js` draws one strip, 380px high, at the edge of the cloth, and draws nothing while nothing moves.

## Not done yet

- Chinese, Japanese and Korean text uses the visitor's own serif: those fonts are too large to ship with one design.
- In a right-to-left résumé the ribbon stays at the left edge, as the brief places it.
- With scripts off the ribbon still works on tablet and desktop, but the folded one on a phone is left out.
