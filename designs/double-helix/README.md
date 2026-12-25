# Double Helix

Two strands wound around each other down the page, one for skills and one for work, and nothing on it stands alone: every rung joins a skill to a piece of work that used it. At the top the strands hang apart with the person's name between them. Scrolling draws them together and sets them turning; the pair level with the reader's eye faces front in yellow. Choose a skill and every rung that carries it lights up, down the whole page and on the small strand at the edge. Full brief: [133-double-helix](../../briefs/133-double-helix.md).

The helix is only a picture of things that come in pairs. Nothing here says that what a person can do is inherited or fixed: every pair is something they did.

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The open top: name, title and place, first sentence, the rest | `basics.name`, `label`, `location`, `summary` | each on its own |
| A bracketed gene for each job | `work`: employer, position, years, summary | there are no jobs |
| The rungs of a gene | `work[].highlights`, then the projects done in that job: `description`, and each of `projects[].highlights` | a job with none of these gets one rung from its summary, or its position |
| A gene for the other projects | projects of no single job, and `extras.sideProject` | there are none |
| The last gene, "Education" | `education`, each beside the first job that starts in the year it ended or later | there is none |
| The flat ladder, "Every skill, once" | `skills` | there are none |
| Between the loose ends | `extras.why`, `how`, `outside` (or `interests`), `next` | each on its own |
| Contact, on the loose ends | `basics.email`, `url`, `profiles` | all are empty |

`basics.image` is not used: the design has no photograph.

Genes run from the present at the top to the oldest at the foot. The gene of other projects stands where its newest date puts it, or after the jobs when nothing in it is dated. A gene shows eight rungs; "Read the full sequence" adds the rest in place.

## How pairs are made

A résumé does not say which work used which skill, so a pair is only made where its words say so:

1. **You say so**, in the `pairs` setting. This wins over everything below.
2. **The line names the skill:** "Rebuilt the ledger in Go" is paired with "Go". Capitals do not matter, except for names of three letters or fewer. "Waterfront" and "Waterfronts" count as one.
3. **The project lists it** in its `keywords`. "Drainage" also finds "Grading and drainage". The skill goes on the first line of that project that names no skill itself.

A line that names several skills gets a rung for each. The meaning of words is never guessed at.

What finds no partner is shown that way. Work with no skill keeps its rung, with a **hollow left end** and the words "no skill named" (left unsaid when the résumé has no skills at all). A skill with no work stands on the flat ladder with a **hollow right end** and "No work on this page names it".

A project belongs to a job when either names the other in its text, or when its dates fall inside exactly one job. The second kind is marked "Project in the same years", because the dates are all there is to go on. The `genes` setting corrects both.

In Education the right-hand end is only what came next by date. The page says "and what came next", not that one led to the other.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `pairs` | `{ "Start of a line of work": ["Skill", ...] }` | Sets the skills of that line, replacing what was found. The key can be the first words of a highlight, description or summary (whole words), or the name of a project or employer, for all of its lines. An empty list leaves the work unpaired. Skills that are not in the résumé, and lines that match nothing, are ignored. |
| `genes` | `{ "Project": "Employer" }` | Which job a project belongs to. An empty text puts it with the other projects. |
| `keywords` | `"match"`, `"show"` | `match` uses project keywords only to find skills. `show` also puts keywords that are not in `skills` on the skill strand: right when yours are tools, wrong when they are topics. |
| `sections` | any of `work`, `projects`, `education`, `skills`, `more`, `contact` | Which parts there are. `skills` is the flat ladder; the skill strand stays. `more` is why, how, away from work and next. The order is fixed. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` mirrors the page when the name and summary are mostly in a right-to-left script. |
| `colors` | `page`, `text`, `skill`, `work`, `rung`, `facing` | Hex colours, `#rgb` or `#rrggbb`. Anything else is ignored. |

The `pairs` here belong to the sample résumé. Replace them with your own.

Fonts: Bricolage Grotesque and Figtree (SIL Open Font License), loaded at build time and served from your own site. Scripts they do not have use the visitor's own fonts.

## Widths

- **Desktop (1280px):** the spine stands in the middle, skills left, work right. The gene's name stays in the outer margin, beside its bracket, while its rungs go by.
- **Tablet (820px):** the margin folds into a band over each gene, name on one side of the spine and summary on the other, and the bracket moves to the edge of the page.
- **Phone (390px):** the strands open the whole width of the screen for the name, then draw in to a narrow spine at the left edge. Each pair is two stacked lines beside it, and the bracket is a cap over the gene's name.

In a right-to-left page everything is mirrored, on a phone too.

## Using it

- **Choose a skill** to follow it. A bar at the foot says how many pairs it has and where, and steps from one to the next. Choose it again, press Clear or press Escape to stop.
- **The strip** at the edge is the whole page; click or drag it to move (desktop and tablet).
- **Keyboard:** the first Tab opens a list of the genes to jump to. Every skill is a button.

## How it works

`model.js` makes the pairs. `helix.js` measures where each row of text ended up and draws the strands to match, so rows can be any height. The strands turn once in every 900 pixels of scrolling and stop with the page. Round the pair at eye level they give a little, so that it is always flat on with the skill at its own end.

With reduced motion the ladder is twisted and still, and only the yellow follows the reading. Without scripts, and on paper, every gene is a plain list beside a flat ladder, with every rung shown.

## Not done yet

- The brief gives every gene at least two rungs. A job with only one thing to say has one here, because a second would have to be made up.
- The design's own words are English in every language.
- Without scripts the strands at the open top and the loose ends are not drawn.
- The strip draws fewer turns than the page has when they would be too small to tell apart.
