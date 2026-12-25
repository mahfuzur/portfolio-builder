# Clay Stop-Motion

Small tabletop sets made of modelling clay, thumbprints left in, with one rounded clay figure in all of them. The film only runs while somebody holds it. Full brief: [179-clay-stop-motion](../../briefs/179-clay-stop-motion.md).

## What a visitor does

- **Presses and holds anywhere on a set.** The figure plants its sign, climbs, sculpts, picks up tools, reads or posts a letter, one hard pose after another, and paper cards come in as it goes. Letting go stops it on that pose. Holding the space bar does the same.
- **Clicks, taps or presses Enter instead.** The film goes on by itself as far as the next card, then stops. Another press stops it sooner. Nobody has to hold anything.
- **Presses Play** to run the whole film, or **Show all** to have every set finished with all its cards. With Show all on, the dots and arrow keys go through the sets as ordinary pages.
- **Holds on past the end of a set.** Floor, scenery and figure are rolled into one striped ball, and the next set is pulled out of it.
- **Presses the figure.** It goes flat under the finger, with the thumbprint in it, and stands up again over three frames.
- **Goes straight to a set** with the clay dots, or with the left and right arrow keys. A dot is a ball for a set still to come, is pressed flatter while its set plays, and is a patty when the set is done.

Cards that have come in once stay when the visitor comes back to a set. Presses on paper, links and buttons do not run the film, so the text can be selected.

## What it shows

| Set | Comes from | Left out when |
| :--- | :--- | :--- |
| The sign | `basics.name`. Cards: the first sentence of `summary` with `label` and `location`; the rest of `summary`; `extras.why`, `how`, `outside` (or `interests`), `next`, `sideProject` | never; with nothing but a name it has no paper |
| The staircase | `work`, one step per job, oldest at the bottom, the start year stuck on the step | there are no jobs |
| The shelf | `projects`, one small sculpture each | there are no projects |
| The rack of tools | `skills`, one tool per group, with the group's name on a tag while it is held up | there are no skills |
| The book | `education`, on one card. One closed book in the pile per entry, five at most | it is empty |
| The postbox | `email`, `url`, `profiles` | all are empty |

- A staircase has six steps. Seven jobs or more make two sets, "Earlier jobs" and "Later jobs". Past twelve, the oldest share one card on the landing.
- The shelf takes eight sculptures, and further projects share a card, "Also made". The rack takes seven tools; the figure points at the cards of the rest.
- The sculptures, tools and colours stand for nothing about the person. The one on the shelf is repeated on its card.
- A longer name gets a wider sign, then two lines, then a banner along the back wall.
- For a name in a right-to-left script the sets are mirrored, the figure climbs leftward and the paper stands on the left.
- `basics.image` is not used.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which sets there are. The order is fixed. Without `about` the sign stays and its cards go. |
| `figure` | `"blue"`, `"red"`, `"yellow"` or `"green"` | Which clay the figure is made of. |
| `colors.backdrop`, `blue`, `red`, `yellow`, `green`, `text` | a hex colour | The card behind the sets, the four clays, and the ink. |

Fonts: Fredoka and Atkinson Hyperlegible, with Noto Sans for scripts they lack (all SIL Open Font License), served from your own site.

## How it is made

Everything is drawn in SVG. One filter pushes the edge of a shape about with noise, rounds it, lights it from the upper left and gives it a shadow; there is one for small, one for middling and one for large pieces. Thumbprints are drawn. No pictures are loaded.

The film runs at eight frames a second and a pose lasts two. Between frames only the edges shift, by a few units and through three positions, so nothing flips to and fro. Played from end to end and measured frame by frame, no part of the picture gets lighter and darker again three times within a second.

## Widths

- **Desktop:** the set fills the screen, the figure to the left, the cards threaded on one long stick to the right. More cards than fit scroll there.
- **Tablet, upright:** the set takes the upper part, the cards lie in two columns on the table below it.
- **Phone:** the set takes the top half, the cards one under another, and the two buttons move below the dots.

With reduced motion nothing moves: every set stands finished with all its cards, and Play becomes "Next set". Without scripts all the sets stand finished one under another on an ordinary page, and the dots are links to them. All text is in the page from the start, and reaching a link with Tab brings in its card.

## Not done yet

- The brief asks for the set to be rolled up "in five frames". It is five poses, and like all the others each lasts two frames, so that the change can be followed.
- The brief has long paragraphs scroll inside their own card. Here the whole column of cards scrolls instead, so no card has a scroll bar of its own.
- The words on the buttons and signs ("Experience", "Hold on for the next set") are English whatever the language of the résumé.
