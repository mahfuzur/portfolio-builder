# Anatomy Atlas

One plate from an old atlas of the body: a plain standing figure, faceless and the same for everybody, engraved on cream paper under the person's name. Four clear leaves are bound over it, each printed in one ink. Laying them and lifting them is how the résumé is read. Full brief: [130-anatomy-atlas](../../briefs/130-anatomy-atlas.md).

## What a visitor does

- **Lays and lifts leaves** with the four tabs in the binding, or with the keys `1` to `4`. Shortly after the page opens, the first leaf lays itself to show how it is done.
- **Reads the labels of the leaf on top.** The last leaf laid is on top; the ones beneath show at a third of their strength.
- **Puts one leaf over another to see how they are joined.** With muscle and vessels both down, each post and project carries in red the skills that appear in its text. With bone laid over vessels, each place of study names the first post that followed it.
- **Chooses a label.** Its part of the figure is inked in full, together with whatever it is joined to: the organs a vessel feeds, the muscles a post used. The caption beside the plate has the whole entry. `Escape` lets go of it.
- **Scrolls down** to the explanation of the plate, which prints all four leaves as lists, whether they are laid or not.

## What it shows

| On the plate | Comes from | Left out when |
| :--- | :--- | :--- |
| The bare figure, its title and its caption | `basics.name`, `label`, `location`, the first sentence of `summary` | never; each line goes when it is empty |
| Bone | `education` | it is empty |
| Muscle, neighbouring muscles for one group | the `keywords` of `skills`, or the skill itself when it has none | there are no skills |
| Vessels, in order from the heart outward | `work`, newest first | there are no jobs |
| Organs, each on a branch from its post | `projects` and `extras.sideProject` | there are none |
| Nerves running out to links | `basics.email`, `url`, `profiles` | all are empty |
| "The person", in the explanation | the rest of `summary`, `extras.why`, `how`, `outside` (or `interests`), `next` | all are empty |

A leaf holds twelve labels. When there are more it is split into plates a, b, c, with a small pager on its tab (over the caption on a tablet, over the list on a phone). `basics.image` is not used: the figure is a diagram, not a portrait, and it never changes with the person.

## How things are joined

Nothing is guessed about the person; every join comes from the résumé's own words and dates.

- **A skill belongs to a post or project** when its telling word appears in that text. "Grading and drainage" is found by either half, and "planted" finds "Planting design". Common words such as "design" or "management" do not count, and a name of three letters or fewer has to match its capitals.
- **A project belongs to a post** when one names the other, or else when the post's dates cover most of the project's. The caption says which of the two it was. A project that fits no post is printed without a branch.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `bone`, `muscle`, `vessel`, `nerve` | Which leaves are bound over the plate. Their order is fixed. |
| `opening` | one of the four, or `"none"` | The leaf that lays itself after the page opens. When that leaf has nothing on it, the first one that does is used. |
| `colors.paper`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The paper, and the figure and text. |
| `colors.bone`, `colors.muscle`, `colors.vessel`, `colors.nerve` | a hex colour | The ink of each leaf. Its labels use the same colour darkened with `ink`, so that they can be read. |

Fonts: Old Standard TT for titles, numbers and labels, Gentium Book Plus for captions. Noto Serif, Noto Naskh Arabic and the Noto Serif for Hebrew, Devanagari and Bengali stand in for other scripts. All are under the SIL Open Font License, loaded at build time and served from your own site.

## Widths

- **Desktop** (from 1100px): the plate with labels in both margins, the binding, and a narrow column with the tabs and the caption.
- **Tablet** (820px): the tabs stand upright along the fore-edge and the caption lies under the plate.
- **Phone** (390px): the plate fills the width. Labels are numbered dots, with a numbered list beneath that opens in place, and the four switches stay in a row at the bottom.

A name in a right-to-left script binds the book on the other side: tabs on the left, and the wipe runs the other way.

## Fallbacks

- **Reduced motion:** a leaf appears or vanishes at once.
- **Scripts off:** the bare plate, then all four lists.
- **Screen readers:** the tabs are switches named by meaning ("Muscle: skills"), the labels are buttons in the order of their numbers, and the explanation holds everything under headings.

## The drawings

Every line is made by the code in `drawing/`: an outline, a swelling line laid along a form, and a tapered line cut in from its shaded edge. They follow no real plate. The head is blank on every leaf and the skull is seen from behind, so the figure never has a face.

## Choices worth knowing

- The brief says that labels belong to the leaf on top, and also that muscle over vessels keeps the blue labels of the posts. So with those two down the posts keep their labels whichever is on top. Lift the vessels to read the skills alone.
- The current post lies nearest the heart and the oldest furthest out.
- The explanation is visible to everyone, not only to screen readers, so that nobody has to lay a leaf to read the résumé.

## Not done yet

- The words the plate adds itself, such as "Falls within the years at", are in English whatever language the résumé is in.
- Chinese, Japanese, Korean and other scripts without a face in the list above use the serif on the visitor's own device.
- The brief gives the plate a width of 560px. Here its size follows the height of the window, so that the whole figure is in view: about 260px of engraving on an 800px high window with the labels beside it, and more on a taller one.
