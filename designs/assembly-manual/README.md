# Assembly Manual

A flat-pack instruction booklet about a person. The cover shows a finished shelving unit and a round-headed figure who is pleased with it. Inside, the unit is built step by step in line drawings, and every step is a part of the résumé. Full brief: [041-assembly-manual](../../briefs/041-assembly-manual.md).

## What a visitor does

- **Presses Down or Right.** The next panel comes to the centre and its part, filled orange, travels along its dashed lines into place. Then a screw makes three quarter-turns. In step one it is a cam lock that turns half round and clicks.
- **Presses Up or Left.** The last part comes off again in front of them, and the page goes back to a unit that is one module shorter.
- **Uses the two large arrows** instead, or simply scrolls. The panel in the middle of the window is always the one being built. A panel taller than the window is read to its end before the arrows leave it.
- **Takes one part off** with the small button beside a drawing, and puts it back.
- **Follows a letter.** Fittings in a step lead to the parts list, a count in the parts list leads to the first step that uses the fitting, and the numbered list under the finished unit leads to every step.

## What it shows

| Panel | Comes from | Left out when |
| :--- | :--- | :--- |
| Cover | `basics.name`, `basics.label`, the first sentence of `basics.summary` | never; each text when it is empty |
| Before you begin | the rest of `summary`; `extras.how`, a pair of pictograms for each of its first three sentences; `extras.why` | all are empty |
| Parts | `skills`, a lettered fitting for each keyword. With more than 26 keywords, one for each group | there are no skills |
| Step one, the base | `education`, a board for each school, three at most | there are no schools |
| A step for each job | `work`, oldest first. A module for each job | there are no jobs |
| Detail circles | `projects`, inside the step of the job they belong to | there are none |
| Optional accessories | projects that belong to no job, up to three to a step when there are more than three, and `extras.sideProject` | there are none |
| Finished | the whole unit with its steps numbered; `extras.next` as a dashed module that is not there yet | there are no steps |
| When not in use | `extras.outside`, or else `interests` | both are empty |
| Part missing? | `basics.email`, `basics.url`, `basics.profiles`, `location` | there are no links |

Without jobs, the projects are the modules. With more than twelve jobs, the earliest are one pre-assembled block that lists what is in it. `basics.image` is not used, since the figure is nobody in particular.

### What the drawing says

- **The height of a module** is the length of the job: up to two years, up to four, or longer (or still going). Without dates all are the middle size.
- **Books** are highlights, a longer one for a longer sentence. **Objects** are projects; which object is only a matter of order. A module with neither gets drawers or doors.
- **A project belongs to a job** when its dates fall inside that job and no other, or when the job's own text names it.
- **A fitting's count** is the number of steps whose text names the skill or shares its telling words. A skill no step names is drawn as a tool and has no count. The words are matched simply, so look at the parts list and correct it with `uses`.
- **The crossed-out pictograms** are always general ones (rushing, not reading the booklet). They say nothing the résumé did not say; the captions are the person's own sentences.

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `before`, `parts`, `education`, `work`, `projects`, `finished`, `rest`, `contact` | Which panels there are. Their order is the booklet's own. |
| `projects` | `{ "Project": "Employer" }` or `{ "Project": "own step" }` | Puts a project in the step of that employer, or in a step of its own. |
| `uses` | `{ "Skill": ["Employer", "Project", "School"] }` | Which steps use a skill, instead of matching words. An empty list makes it a tool. |
| `objects` | `{ "Project": "lamp" }` | The object for a project: `plant`, `lamp`, `clock`, `crate`, `vase`, `globe`, `frame`, `jar`, `radio` or `bowl`. |
| `pictures` | a list of `look`, `make`, `people`, `again`, `slow`, `read` | The pictograms for the first, second and third sentence of `how`. Otherwise its words choose. |
| `direction` | `"auto"`, `"ltr"` or `"rtl"` | `auto` mirrors the page and the drawings for a name in Arabic or Hebrew. |
| `words` | an object | The fixed words, for another language. Keys and English values are in `WORDS` in `model.js`. |
| `colors` | `paper`, `line`, `tint`, `active`, `grey`, `tick`, each a hex colour | The palette. `active` is the part being added. |

## Fonts

Archivo Black for the name and numerals, Atkinson Hyperlegible for captions, DM Mono for letters and counts. Noto Sans (with its Arabic, Hebrew, Bengali and Devanagari families) writes the scripts those lack. All are open licensed, loaded at build time and served from your own site. Chinese, Japanese and Korean use the reader's own system font.

## Widths

- **Desktop (1280px):** the 640px column. Project details hang in the right margin, each on a line from its object; the arrows stand in the left margin.
- **Tablet (820px):** the same column with larger drawings. Details sit side by side under the drawing, and the arrows stand in the right margin near the thumb.
- **Phone (390px):** the column is the screen. Details are stacked, the parts list is two across, and the arrows are 56px in a bar at the bottom.

## Other ways of seeing it

With reduced motion every part is in place and the page jumps between panels. Without scripts all panels are shown in order, built, with every text open and no arrows. Each drawing has a one-sentence description. Arabic, Persian, Devanagari and Bengali names count the steps in their own digits, and in a right-to-left booklet the Left arrow goes forward.

## How it is made

`iso.js` is a small isometric pen at a fixed 30 degrees: blocks, turned solids and pots. `unit.js` places the modules and draws them, always on the lowest column so that the next one can come down from above. `things.js` holds the objects, fittings and tools, `figure.jsx` the figure and its pictograms, `Drawing.jsx` the steps and their timing, and `model.js` turns the résumé into panels.

## Not done yet

- A résumé does not say which job used which skill. The counts and ringed letters come from matching words, and a skill that nothing matches has neither.
- The résumé holds nothing about how the person does *not* work, so the crossed-out half of each pair of pictograms is general.
- On phones the widest drawings are 322px rather than 358px, since they stand inside the frame of the panel.
- Headings and buttons, and "now" in the years, are in English until `words` is filled in.
- The one-sentence descriptions of the drawings are in English whatever `words` says.
- Fittings repeat after fourteen skills and tools after ten; the letters stay different.
- A module holds as many books and objects as fit. Every project still has its circle and text.
- On phones and tablets only the details in the row next to the drawing are joined to their objects by a line; further lines would cross the text.
- With more than six accessories the objects on the finished unit are not numbered; the list under it still names them all.
