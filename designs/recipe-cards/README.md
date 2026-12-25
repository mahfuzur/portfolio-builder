# Recipe Cards

An enamel tin on a kitchen table, its lid tipped back, packed with handwritten index cards. Every piece of work is written up as a recipe. The visitor takes a card out to read it, then taps an ingredient to see which other cards use it too. Full brief: [039-recipe-cards](../../briefs/039-recipe-cards.md).

## What it shows

| Part | Comes from | Hidden when |
| :--- | :--- | :--- |
| Lid label | `basics.name`, `basics.label`, `basics.location`, the first sentence of `basics.summary` (or of `extras.why`, `how` or `outside`) | never; only the name is always there |
| Basics | "How I work": the rest of `basics.summary`, `extras.how` as the method, `extras.why` as the note. "What I like": `extras.outside`, with `interests` as ingredients | all are empty |
| Slow Cooks | one recipe per job | there are no jobs |
| Quick Bakes | one recipe per project, then `extras.sideProject` | there are none |
| Pantry | one shopping list per skill group. Skills without keywords share one list, "Always in the cupboard" | there are no skills |
| Learnt From | one card per school | there is no education |
| Pass It On | `basics.email`, `basics.url`, `basics.profiles`, and `extras.next` as the note | there are no links. `extras.next` then moves to "What I like" |

**How a recipe is written.** Nothing on a card is made up. `recipes.js` sorts the résumé's own words:

- *Serves* is the employer. For a project it is a phrase from its own text ("for the two nearest schools"), or the `serves` setting. Without either, the card says *Made at* and names the job the project belongs to by name, or the only job that covers its years.
- *Ingredients* are a project's keywords, plus any skill the text mentions and the people it names ("a studio of six"). A job also gets the keywords of a project when one of the two names the other.
- *Method* is the summary and highlights. The highlight that reads most like a result goes to the bottom as *How it turned out*.
- "Waterfront" on a project and "Waterfronts" in the skills count as one ingredient.

## Using it

| | |
| :--- | :--- |
| Mouse, touch | Tap a title to take the card out. Tap an ingredient, and the other cards that list it hop up. "Turn over" shows the back of a long recipe. "Put it back", or a tap on the table, returns it. Tap a divider to bring its cards forward. |
| Keyboard | Up and Right go to the card behind, Down and Left to the one in front, Home and End to the first and last. Enter takes a card out, Escape puts it back. |

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `basics`, `work`, `projects`, `skills`, `education`, `contact` | Which dividers there are, and their order from the front of the tin. |
| `labels.<section>` | a short text | What is written on that divider. |
| `serves` | `{ "Project name": "who it was for" }` | Fills in *Serves* for a project. |
| `hop` | `true` or `false` | Whether the first card hops up when the page opens. |
| `marks` | `true` or `false` | Cup rings, grease spots and worn corners on the cards. |
| `colors.linen`, `colors.enamel`, `colors.card`, `colors.rule`, `colors.line`, `colors.ink` | a hex colour | The table, the tin, the cards, the red rule, the blue lines, the writing. |

Fonts: Indie Flower, Josefin Slab and Noto Sans (all SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the tin in the middle, a mug and a pencil beside it. An opened card stands to the right and the tin slides left, so every title stays in sight.
- **Tablet (820px):** a larger tin with 44px titles. An opened card is held above it.
- **Phone (390px):** the dividers are a row that scrolls sideways, and the tin shows one section at a time. An opened card fills the space above.

When the titles do not all fit, the section being read stays open and the others close up to their edges. A section with more than ten cards has its count on the divider. Without scripts, every recipe is printed in full under its divider. With reduced motion, cards appear in place. Right-to-left names mirror the tin and the cards.

## Not done yet

- On a phone or tablet, titles in a long section do not overlap more tightly, because each has to stay 44px high for a finger. The pile scrolls inside the tin instead.
- A card has two sides. If a text is too long for both, that side scrolls.
- The search for people, results and "for whom" reads English only. In other languages a card simply has fewer of these lines.
- The printed words ("Ingredients", "Method", "Put it back") are in English. Only the divider names can be changed.
- Chinese, Japanese and Korean use the visitor's own font.
