# Patchwork Quilt

A quilt laid flat, pieced from ordinary printed cloth. The largest patch is plain calico with the person's name worked on it in red chain stitch; every other patch carries a small woven label naming a job, a project or a note. Pick a patch and a needle sews a dashed line round it, then the cloth folds back and the text is underneath. Full brief: [177-patchwork-quilt](../../briefs/177-patchwork-quilt.md).

Every print, stitch and thread is drawn in code. There are no photographs of cloth, and the prints are made up for this design: they copy no brand and no named or traditional quilt pattern.

## What a visitor does

- **Picks a patch.** The needle starts at its top corner and runs round the edge. When the line meets itself the patch grows where it lies, and its neighbours move aside. A second press while the needle is on its way opens it at once.
- **Closes it** by pressing its label again, with Escape, or by picking another. One patch is open at a time.
- **Sees what has been read.** The stitched line stays, and a patch that has one opens without waiting for the needle.
- **Follows a skill.** Under a skill square are the places in the résumé that mention the same word. Pressing one opens that patch.

With a keyboard: Tab goes from patch to patch, along the rows as they lie at that width and after the name. Enter or Space opens and closes. The focus mark is a black and white whip stitch over the edge.

## What it shows

| On the quilt | Comes from | Left out when |
| :--- | :--- | :--- |
| Calico block | `basics.name`; the first sentence of `basics.summary` in running stitch; `basics.label` and `basics.location` on its label. Under it: all of `summary`, then `extras.outside` and `interests` as "At home" | never; each line only when empty. With nothing under it, it is not a button |
| Indigo ticking | `work`, one patch per job: position, employer and years; under it `summary`, `highlights`, `url` | there are no jobs |
| Red gingham | `projects`: name and years; under it `description`, `highlights`, `keywords`, `url` | there are none |
| Sprigs, faded check, tacked calico | `extras.why`, `extras.how`, `extras.next`. The last is only pinned on so far | each when it is empty |
| Mustard with large dots | `extras.sideProject` | there is none |
| Sage sprigs with a year in a ring | `education` | there is none |
| Indigo with the maker's label | `basics.email`, `basics.url`, `basics.profiles`: the first four as buttons, all of them in full underneath | all are empty |
| Border strip of mustard squares | `skills[].keywords`, one word to a square; a skill without keywords is a word itself | there are none |

- More than ten jobs: the newest nine keep a patch each, and the rest are gathered into one block of scraps that opens to a list. Projects are gathered after twelve, courses after six, in the same way. More than 36 skill words: the last square holds the rest.
- "Mentioned in" is a plain search for the word, singular or plural, in the job and project texts. Nothing is guessed.
- `basics.image` is not used.

## What a patch's size, cloth and stitching mean

None of them rates a job, a skill or a year.

- **Size** comes from the kind: a job, a course and a note are single squares, a project, the side project and the contact patch are doubles, the name and a block of scraps are four squares. A note is cut double when a row would otherwise have a hole, and with fewer than nine patches a job may be too.
- **Cloth** says what kind of thing it is. The cut of it (width of stripe or check, light or dark, now and then crosswise) is worked out from the title's letters, only so that neighbours differ. The mustard prints change with the skill group.
- **Stitching** has one colour for each cloth, chosen to show on it. A line round a patch means only that this visitor has opened it. It is forgotten when the page is left.
- **Place:** newest first among jobs and among projects, mixed so that equal cloths seldom touch. The contact patch keeps the bottom corner. Cells with nothing to sew on are plain quilted sashing.

## Widths

- **Desktop (1280px):** six columns, the name a little above the middle. An open patch is four squares wide and at least three high. The skills are one row where they fit.
- **Tablet (820px):** four columns with the name in the middle and patches all round it. An open patch takes the whole width.
- **Phone (390px):** two columns under the name. Projects span both, an open patch takes the full width and pushes the rows below it down, and the skills stand two to a row.

A small résumé makes a small quilt: two columns fewer, in the middle of the table. There an open patch is two squares wide, beside the name.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `notes`, `experience`, `projects`, `side`, `education`, `skills`, `contact` | Which patches are sewn on. Without `about` the name block stays, and does not open. The order is fixed. |
| `sewName` | `true` or `false` | Whether the name is stitched letter by letter when the page opens. |
| `colors.calico`, `indigo`, `red`, `mustard`, `sage`, `ink`, `sashing`, `table` | a hex colour, `#rgb` or `#rrggbb` | The cloths, the thread and text, the strips between the patches, and what the quilt lies on. |

Values that are not valid are ignored.

Fonts: Courgette (name), Bitter (reading text), Patrick Hand (labels), all under the SIL Open Font License, loaded at build time and served from your own site.

## How it is built

- `model.js` turns the résumé into patches. `layout.js` pieces them on six, four or two columns during the build, so the quilt is right before any script runs, and moves them for an open one.
- `prints.js` holds the cloths, as small SVG tiles.
- `skeleton.js` finds the line a needle would follow: it paints a word on a hidden canvas, thins it to its centre line and walks it. `Stitched.jsx` lays chain stitch or running stitch along that line. The words themselves stay real text underneath, as the pencilled pattern.
- `Needle.jsx` sews round a patch. `Under.jsx` is what lies under each kind of patch, and the plain page.

With reduced motion the name is finished from the start, the line round a patch is drawn at once and nothing slides. Without scripts the page is a plain list of sections on calico.

For a right-to-left name the whole quilt is mirrored: labels sit in the other corner and the needle runs the other way.

## Not done yet

- The brief wants stitches at thirty a second. That holds for single squares; round a large patch the needle goes faster, so that nobody waits longer than 1.7 seconds.
- The brief asks for the stitch effect on the outline of non-Latin names. They are stitched along the middle of each stroke instead, like the others, which stays readable in dense characters.
- On a tablet, opening a patch near the top moves the name block below it, because the open patch needs the whole width.
- The words the design adds itself ("Why I do this", "Get in touch", "now") are in English.
- Greek, Cyrillic, Arabic, Chinese and other scripts use the visitor's own fonts.
- Looked at only in Chrome.
