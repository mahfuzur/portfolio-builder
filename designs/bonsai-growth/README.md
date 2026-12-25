# Bonsai Growth

A shallow grey-blue pot on a low stand, on a bench against a plaster wall, with a seedling of two leaves in it. The person's name is on the wooden label beside it. Scroll, and the trunk climbs in a slow double curve and sends out a branch for each job, wired into shape and ending in a flat pad of leaves. Scroll back and the wood withdraws. At the very end one pale shoot opens at the top. Full brief: [186-bonsai-growth](../../briefs/186-bonsai-growth.md).

Tree, pot, stand and tools are drawn in code. The craft is treated as a craft: there is no lettering, seal or ornament borrowed for looks, and the page says nothing about what such a tree means.

## What a visitor does

- **Scrolls.** The trunk grows from its tip and thickens from the base. A branch comes out thin and green, turns brown, and its pad fills leaf by leaf. The camera steps back as the tree needs room.
- **Reads.** The branch being read has a sheet of paper open beside it, tied to its foliage with a thread, and copper wire is wound round it. Earlier branches keep a paper tag with a title and years.
- **Clicks a tag** (or the branch, or its leaves) to go back to it. Resting the pointer on a tag winds the wire on that branch and shows the one line about it.
- **Opens a bud.** Each project is a flower bud. Choose it on the tree or on the sheet, and it flowers and its note opens.
- **Presses "See it grown"** to go straight to the finished tree and the contact links.

## What it shows

| On the page | Comes from | Left out when |
| :--- | :--- | :--- |
| The wooden label | `basics.name` | never |
| Under the bench | `basics.label`, `location`, the first sentence of `summary` | each on its own |
| "About", beside the young trunk | the rest of `summary`, `extras.why` | both are empty |
| The first low branch, and the roots spreading | `education` | there is none; the roots then stay short |
| One branch per job, earliest lowest | `work` | there are no jobs |
| Flower buds | `projects`, on the branch of their job, or on the crown when they belong to none | there are none |
| Tools on the bench | `skills`: one tool for each of the first six groups; the sheet lists them all. `extras.how` is under them | both are empty: the bench is bare |
| A small second pot, "On the side" | `extras.sideProject`, `extras.outside` (or `interests`) | all are empty |
| The new shoot | `extras.next`, `basics.email`, `url`, `profiles` | the shoot always opens, but carries no words |

`basics.image` is not used: the tree stands in for it.

## What the tree is measured by

**Nothing about the tree rates a period of the person's life.**

- **Trunk height** follows the number of branches and nothing else. One job makes a short young tree. Eight branches make the tallest.
- **Branch length** follows a branch's place in the order: lowest longest, highest shortest, because that is how such a tree is shaped. It is not how long a job lasted or how much it mattered.
- **Foliage** follows the length of the branch. A branch with two or three periods has two or three smaller pads.
- **Which side** only alternates. The low education branch is always short and on the side away from the label.
- **Buds** are a count: one for each project, up to twelve on one pad. The sheet lists them all.
- **Which tool** stands for which skill group is only the order.
- **Bark, bends of a branch and single leaves** come from the letters of the name, so the same résumé always grows the same tree.
- **Nothing is ever cut or lost.** The wire comes off a branch when the visitor moves on, and wood withdraws only because the page was scrolled back.

## How the words are chosen

- **Order** is by start date. When a job has no date, the order of the résumé is kept, turned round.
- **More than eight jobs:** the earliest share the lowest branches, up to three on each, and a tag with "+2" stands for them until that branch is read. Beyond twenty-four, the very earliest share one sheet called "Earlier work".
- **A tag** has 28 characters: the position, or the employer when two jobs have the same position. The sheet always gives both in full.
- **The one line** beside the wire is yours if you set `shaped`. Otherwise it is the first sentence of the job's own `summary`. A résumé does not say what shaped a period, so the page does not claim to know.
- **A project belongs to a job** when one names the other in its text, or else when its dates fall inside exactly one job. The sheet calls them "Projects from this period". `belongs` corrects this.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `education`, `experience`, `projects`, `skills`, `aside`, `contact` | Which parts grow. The order is fixed. |
| `shaped` | `{ "Employer": "One line" }` | Your own line about what shaped a period: a mentor, a move, a decision. |
| `belongs` | `{ "Project": "Employer" }` | Puts a project on the branch you say. An employer that is not in `work` puts it on the crown. |
| `direction` | `"auto"`, `"ltr"`, `"rtl"` | `auto` mirrors the tree, the label and the sheets when the résumé is mostly in a right-to-left script. |
| `colors` | hex colours for `wall`, `glaze`, `bark`, `foliage`, `moss`, `ink` | The palette. The bench, the shadows and the paper are mixed from these. |
| `words` | for example `{ "skills": "Kunnskap" }` | The page's own words: `about`, `why`, `education`, `experience`, `projects`, `otherProjects`, `periodProjects`, `skills`, `how`, `aside`, `outside`, `contact`, `next`, `earlier`, `email`, `website`, `now`, `scroll`, `finish`, `scrollCalm`, `finishCalm`, `goTo`. |

Fonts: Shippori Mincho and M PLUS 1p (SIL Open Font License), loaded at build time and served from your own site. Both cover Japanese, so each comes as many small files; a browser loads only the few it needs. Other scripts use the reader's own system font, always written horizontally.

## Widths

- **Desktop (1280px):** the tree in the middle, and the open sheet beside it on the side of its branch.
- **Tablet (820px):** the tree has the upper three fifths, and the sheet opens under the bench, towards the side of its branch. Tags are at least 44px high.
- **Phone (390px):** the tree has the upper half. Tags become numbered labels at the two edges, and the same number heads the sheet in the lower half.

On a low wide screen, such as a phone on its side, the sheet stands beside the tree and the tags are numbers.

A sheet that is longer than its place moves up by itself as the page scrolls on.

## Without motion, scripts or a mouse

- **Reduced motion:** the tree is grown from the start and the camera stands still. Scrolling only changes which sheet is open.
- **No scripts:** the grown tree stands at the head of a plain page with every text in reading order, and the project notes still open.
- **Keyboard:** Tab goes from tag to tag, and to the notes and links of each. Whatever takes focus is grown first.
- **Screen readers** get plain headed sections, with the jobs as an ordered list, earliest first. The drawing is left out.

## Not done yet

- The "About" sheet has no tag of its own. It is reached by scrolling, not by Tab.
- The brief asks for a line about what shaped each period on every branch. It is only there in your own words when `shaped` is filled in (see above).
- The seventh skill group and later ones have no tool on the bench.
