# Contact Sheet

A photographer's contact sheet on a light table: strips of tiny frames on black paper, gone over with a red grease pencil. A loupe enlarges whatever is under it, and a circled frame opens as a full print with its story. Full brief: [124-contact-sheet](../../briefs/124-contact-sheet.md).

## What it shows

| On the sheet | Comes from | Hidden when |
| :--- | :--- | :--- |
| The pencilled name and the sentence after it | `basics.name`, the first sentence of `basics.summary` (or `basics.label`) | there is no summary and no label |
| First strip, "About" | `basics.summary` with every skill, `extras.why`, `extras.how`: a circled frame each | all are empty |
| A strip for each job | `work`: role, employer and years on the label. The first circle is the job itself, then its projects, then its highlights | there are no jobs |
| Two red stars | `projects`, on the strip of the job they belong to | there are no projects |
| A strip called "Projects" | projects that belong to no job, four to a strip | every project found its job |
| Yellow writing in the margin | `skills` and the subjects of the projects on that strip | nothing fits that strip |
| "Off the clock" | `extras.outside` with `interests`, `extras.sideProject`, `extras.next` | all are empty |
| "Education", the last strip, always roll 1 | `education` | there is none |
| The rubber stamp | `basics.email`, `basics.url`, `basics.profiles`, place | there are no links |

`basics.image` is optional. If it is there, it is shown in black and white on the first strip. Every other picture is drawn by code from a number: fourteen kinds of view (sea, stairs, a doorway, rain on water), softened and grained. They show nobody and no real place, and no kind comes back until the others have been used.

## How to use it

- **Move** the pointer over the sheet and the loupe goes with it, three times life size. The pencilled notes under the frames can only be read this way, or on the print.
- **Click** a circled frame. A five-leaf shutter closes on it and opens on the print. Arrow keys turn to the next print, Escape goes back.
- **Keyboard:** Tab reaches the circled frames, the arrow keys go from circle to circle and up and down the strips, Enter opens. The loupe goes along.
- **Touch:** tap a circle to open it. Press and hold, and the loupe floats 80px above the finger. A pinch zooms the page as usual.
- **More than six strips** make more sheets, with tabs above them.
- The loupe can be put away with the button at the foot of the sheet.

## How the marks are decided

A résumé does not say which frames were chosen, so these rules do:

- **A circle** means there is something behind the frame. Everything the person wrote is circled. A strip has five frames and at most four circles. What does not fit is told in full in the job's print (or in the last print of the Education strip).
- **The frames without a circle** are other tries at the same picture. They hold nothing.
- **A cross** falls only on one of those empty frames, never on the person's own work, unless `crossed` in the settings names it.
- **A project belongs to a job** when one of them names the other. If neither does, it goes to the job whose years overlap it most, and its print says only "From the same years as". With no dates it goes on the "Projects" strip.
- **A skill is written beside a job** when the job or its projects use the word. The rest stand beside the first strip.
- **The small notes** are, in this order: your own from `notes`, something the dates say ("about 4 years", "the longest stay", "still here"), or a photographer's word for the frame ("keep"). Beside the empty frames stand short sentences from `extras`, then remarks about the picture ("too dark").

## Settings

Edit `design.json` in this folder.

| Setting | Values | What it does |
| :--- | :--- | :--- |
| `sections` | any of `about`, `work`, `projects`, `skills`, `education`, `outside`, `contact` | Which parts are shown. The order of the strips is fixed. |
| `notes` | pairs such as `{ "Fernbank Studio": "first week" }` | Your own pencilled note, up to 90 characters. The name is an employer, project, school, side project, a highlight's full text, your own name, or one of `Why`, `How I work`, `Outside work`, `What comes next`. About 55 characters fit on the sheet; the print shows all. |
| `crossed` | a list of the same names | Strikes that circled frame through. It still opens. |
| `edge` | text, up to 24 characters | The words printed on the edge of the film. The default is invented. |
| `magnify` | 2 to 4 | How much the loupe enlarges. |
| `colors.table`, `colors.sheet`, `colors.red`, `colors.yellow` | a hex colour, `#rgb` or `#rrggbb` | The light table, the paper and the two pencils. Keep the paper dark. |

Fonts: Rock Salt (Apache License 2.0), Fragment Mono and Newsreader (SIL Open Font License), loaded at build time and served from your own site.

## Widths

- **Desktop (1280px):** labels on the left, five frames, yellow notes on the right. The sheet shrinks to fit the height of the window until frames are about 100px wide; below that the page scrolls.
- **Tablet (820px):** labels ride above their strips, so the frames grow, and the yellow notes keep the right margin.
- **Phone (390px):** each strip is cut in two, three frames and then two, and the yellow notes fill the gap. Frames are 110px wide. The loupe is smaller here and shows about two thirds of a frame at a time.

## Choices worth knowing

- Small red writing is a little lighter than the brief's red, which is too dark for small type on black. Circles, crosses and the name use the brief's red.
- The grease pencil breaks up less in small writing than in the name, so that it can be read.
- A name past 40 characters is set on a typed label. Scripts the pencil face does not have use the device's own bold face. A résumé mostly in a right-to-left script turns the sheet round, and its frames count from the right.
- With reduced motion no shutter moves. Without scripts the sheet stands still and every print is listed under it as text.

## Not done yet

- The sheet's own words ("roll", "About", "Off the clock", the remarks) are in English only.
- The pinch is the browser's own zoom of the whole page, not a zoom of the sheet alone.
