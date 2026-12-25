# Diff View

A before-and-after comparison, told in lines of text. The page is split down the middle: what was there before on a faint red tint, what is there now on a faint green one. A line runs between them, and each piece of work has its own line to pull. Full brief: [074-diff-view](../../briefs/074-diff-view.md).

## What a visitor does

- **Pulls a divider** by its round grip, or swipes a block on a touch screen. It has three stops:
  - in the middle, both versions stand side by side, removed lines struck out in red and added lines marked in green;
  - at the far end, only the old state is left, without any marks;
  - at the near end, only the new state is left, and the result stands in large type where the old lines were.
- **Presses an arrowhead** on the grip to move one stop, or uses the arrow keys, Home and End.
- **Sets every divider at once** with Before, Both and After in the bar at the top.
- **Opens a dotted bar** to read the unchanged lines behind it, or a folded block to see it in full.

## Where a "before" comes from

A worse past is never made up. A line stands on the before side only for one of these reasons, and otherwise that side is an empty page with a cursor.

1. **The person wrote it.** In the `highlights` of a job or a project, start a text with `Before:`, `After:` or `Result:`. The first `Before:` is set against the first `After:`, and so on, and the words that differ are marked. Three to six on each side works best.

   ```json
   "highlights": [
     "Before: Rota for four wards written by hand, one full day each week",
     "After: Rota for four wards built from a template in one hour",
     "Result: One hour a week instead of a day"
   ]
   ```

2. **A job followed another.** The role held just before is struck out and the new one added. This happens only when the dates show that the earlier job had ended. Earlier jobs and finished studies are the unchanged lines.
3. **The person's own sentence says so.** In "A loading yard turned into a small park", "replacing lawn with meadow", "from 3 to 12 people" (with a verb of change such as grew or cut) and "instead of the drains", the old part is quoted on the before side. The full sentence always stands on the after side. This works for English only, is not used in a job or project that has `Before:` lines, and can be switched off.

## What it shows

| Block | Comes from | Left out when |
| :--- | :--- | :--- |
| The first block | `basics.name`, `basics.label`, `basics.location`, `basics.summary` | never; only the name is needed |
| Experience: a block for each job | `work` | there are no jobs |
| Projects: a block for each project | `projects`, then `extras.sideProject` | there are none |
| Skills: a green line for each, by area | `skills` | there are none |
| Education: a green line for each | `education` | there is none |
| Why and how | `extras.why`, `extras.how`, `extras.outside` (or `interests`), `extras.next` | all are empty |
| Contact: "Not yet in touch" struck out, the links added | `basics.email`, `basics.url`, `basics.profiles` | all are empty |

The large result is the `Result:` text, or else the first highlight. Without highlights it is the last sentence of the summary or description, or the job title. It repeats words that stand in the list, so screen readers skip it.

Eight jobs and projects show in full, and projects keep up to three of those places. The others fold to a header and a count. A text of more than six sentences puts several on a line. `basics.image` is not used.

## Settings

Edit `design.json` in this folder. A value that is not valid is ignored.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `notes`, `contact` | Which parts show, and in what order. The first block always comes first; without `about` it holds only the name. |
| `inFull` | a whole number, 0 or more | How many jobs and projects show in full before the rest fold |
| `quoteBefore` | `true` or `false` | Whether a "before" may be quoted from inside a sentence (reason 3 above) |
| `colors.ground`, `colors.ink` | a hex colour, `#rgb` or `#rrggbb` | The page and the type |
| `colors.removed`, `colors.added` | a hex colour | The minus and plus signs, the strike-through, the counts and the changed words |
| `colors.removedTint`, `colors.addedTint` | a hex colour | The tint behind the lines; each side's ground is a paler step of it |

Fonts: Source Code Pro and Libre Franklin (both SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** the whole page keeps one centre line. Titles stand left of it, years and counts right of it, and the frames run from edge to edge.
- **Tablet (820px):** the same split with closer margins and smaller type, a 44px grip, 44px links and buttons, and swiping anywhere on a block.
- **Phone (390px):** one side at a time, with a two-part switch above each block. The divider wipes between the two sides, and its grip has a strip of its own under the lines. The red and green marks stay on, and the result follows the lines.

## Without motion or scripts

The first block opens blank and wipes itself to the middle; on a phone it wipes all the way. With reduced motion nothing wipes: the dividers jump between their stops. With scripts off the dividers and the switches go, and each block shows before above after. Screen readers get two labelled lists, and every line says "removed", "added" or "unchanged".

A résumé that is mostly in a right-to-left script turns the page round, with before on the right.

## Choices worth knowing

- The brief gives the old state no caption. When the old state stands alone, the free half says "Before" and the year the work began, in grey.
- The bar at the top is an addition to the brief: the totals, a switch for every block at once and a link to Contact.
- When a divider is let go it travels on to the nearest stop at a constant speed, in about a quarter of a second.

## Not done yet

- The page's own words ("Before", "removed", "Why and how") are in English only.
- Scripts outside Latin, Greek and Cyrillic use the fonts on the visitor's own device.
- A browser without subgrid shows both sides, but the rows are not lined up with each other.
