# Code Editor

An editor window in dark slate. The résumé is a folder of files, each part in a format of its own, and every file can be read as source or as ordinary formatted text. Full brief: [072-code-editor](../../briefs/072-code-editor.md).

## What it shows

| File | Comes from | Missing when |
| :--- | :--- | :--- |
| `readme.md` | `basics.name`, the first sentence of `basics.summary` (or the label, or the newest job), `basics.label`, `basics.location`, and a list of the other files | never |
| `about.md` | `basics.summary` and `extras` (`outside` falls back to `interests`) | all are empty |
| `experience.yaml` | `work` | there are no jobs |
| `projects.json` | `projects`; `result` holds the highlights | there are no projects |
| `skills.csv` | `skills` | there are no skills |
| `education.txt` | `education` | there is no education |
| `contact.card` | `basics.email`, `basics.url`, `basics.profiles`, with name, label and place | there is no address of any kind |

The files are real. Each one is valid in its format, awkward text is quoted as the format asks, and Download saves exactly what the source shows.

## What a visitor does

- **Reads both sides at once.** The lines of one entry and the block they turn into are lit together and joined by a band across the gap. Point at either side, or put the cursor in the source, and the band moves there. Scrolling one side brings the other along.
- **Opens files** from the tree or from the list in the readme. A file's square is hollow until it has been read. The first time, a file types itself in within a second. The readme is typed by hand: the name, a pause, the sentence. A click skips it.
- **Handles tabs:** click to switch, the cross to close, drag to reorder (on a touch screen, hold first).
- **Folds jobs** in `experience.yaml`. With more than eight they start folded to one line each.
- **Picks a view:** Source, Both or Preview.

Keyboard: in the tree, arrows move and Enter opens. In the tabs, arrows move, Enter opens, Delete closes and Shift with an arrow moves the tab. In the source, the arrows, Home and End move the cursor and Enter folds the job it is in.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `experience`, `projects`, `skills`, `education`, `contact` | Which files there are. The order in the tree is fixed. |
| `view` | `"both"`, `"source"`, `"preview"` | The view the page opens in. On a phone, where only one side fits, `both` means the preview. |
| `typing` | `true` or `false` | Whether files type themselves in. |
| `foldOver` | a whole number, 0 or more | With more jobs than this, `experience.yaml` starts folded. |
| `colors.editor`, `sidebar`, `text`, `field`, `value`, `heading`, `note` | a hex colour, 3 or 6 digits | The seven colours of the page. Notes that have to be read are drawn a step lighter than `note`, which colours the line numbers. |

Fonts: Fira Code for file contents and Fira Sans for everything else (both SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** tree, source, the joining band, preview.
- **Tablet (820px):** tree beside the source, with the preview underneath. The two sides are still lit together, without the band.
- **Phone (390px):** one side at a time, the preview first. The tree is a drawer behind the Files button, and the view switch sits at the foot of the screen, under the thumb.

With reduced motion nothing types and the cursor is steady. Without scripts all files are on the page in preview form, one after another. If scripts are allowed but do not arrive, the same page appears after eight seconds.

## Departures from the brief

- The view opens with source and preview side by side, not source alone, so that nobody meets markup without its meaning. Set `view` to `"source"` for the other way.
- The view switch has three positions, not two: a visitor on a wide screen can also have the preview alone.
- The brief gives no colour for headings in the source, and none for the squares. Headings are a pale green, and each file has a colour of its own.

## Not done yet

- `skills.csv` has no `since` column: the résumé format has no date for a skill.
- A job's `place` is the employer's name. The résumé format has no town for a job.
- Scripts that Fira Code does not cover use a monospace from the visitor's own device, not a font that comes with the page.
- File names, field names and buttons are in English whatever language the résumé is in.
